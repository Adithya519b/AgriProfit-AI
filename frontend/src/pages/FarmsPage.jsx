import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import LocationPicker from '../components/LocationPicker';
import { createFarm, deleteFarm, listFarms, updateFarm } from '../services/farmService';

const EMPTY = {
  name: '',
  areaValue: '',
  areaUnit: 'acre',
  irrigationType: 'canal',
  irrigationAvailability: 'full',
  farmingType: 'conventional',
  latitude: '',
  longitude: '',
  locationSource: 'map',
  addressNote: '',
};

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join(' ');
  return data?.message || fallback;
}

function toForm(farm) {
  return {
    name: farm.name || '',
    areaValue: farm.area?.value ?? '',
    areaUnit: farm.area?.unit || 'acre',
    irrigationType: farm.irrigationType || 'canal',
    irrigationAvailability: farm.irrigationAvailability || 'full',
    farmingType: farm.farmingType || 'conventional',
    latitude: farm.location?.latitude ?? '',
    longitude: farm.location?.longitude ?? '',
    locationSource: farm.locationSource || 'map',
    addressNote: farm.addressNote || '',
  };
}

export default function FarmsPage() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await listFarms();
      setFarms(data.farms || []);
    } catch (err) {
      setError(getApiError(err, 'Could not load farms.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }

  function onPick(lat, lng, source = 'map') {
    setForm((p) => ({ ...p, latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)), locationSource: source }));
    setGeoMsg('');
  }

  function useGps() {
    setGeoMsg('');
    if (!navigator.geolocation) {
      setGeoMsg('GPS is not supported by this browser. Please pick the location on the map.');
      return;
    }
    setGeoMsg('Getting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onPick(pos.coords.latitude, pos.coords.longitude, 'gps');
        setGeoMsg(`GPS location captured (accuracy ~${Math.round(pos.coords.accuracy)} m).`);
      },
      (err) => {
        setGeoMsg(`Could not get GPS location: ${err.message}. You can click on the map instead.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function startAdd() {
    setEditingId(null);
    setForm(EMPTY);
    setShowForm(true);
    setNotice('');
    setError('');
    setGeoMsg('');
  }

  function startEdit(farm) {
    setEditingId(farm.id);
    setForm(toForm(farm));
    setShowForm(true);
    setNotice('');
    setError('');
    setGeoMsg('');
  }

  function cancel() {
    setEditingId(null);
    setForm(EMPTY);
    setShowForm(false);
    setGeoMsg('');
  }

  function validate() {
    if (form.name.trim().length < 2) return 'Farm name must be at least 2 characters.';
    const area = Number(form.areaValue);
    if (!Number.isFinite(area) || area <= 0) return 'Farm area must be a number greater than 0.';
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return 'Latitude must be between -90 and 90.';
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return 'Longitude must be between -180 and 180.';
    if (form.latitude === '' || form.longitude === '') return 'Please select a farm location on the map or use GPS.';
    return '';
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    const v = validate();
    if (v) { setError(v); return; }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      areaValue: Number(form.areaValue),
      areaUnit: form.areaUnit,
      irrigationType: form.irrigationType,
      irrigationAvailability: form.irrigationAvailability,
      farmingType: form.farmingType,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      locationSource: form.locationSource,
      addressNote: form.addressNote.trim(),
    };
    try {
      if (editingId) {
        await updateFarm(editingId, payload);
        setNotice('Farm updated successfully.');
      } else {
        await createFarm(payload);
        setNotice('Farm added successfully.');
      }
      cancel();
      await load();
    } catch (err) {
      setError(getApiError(err, 'Could not save farm.'));
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(farm) {
    const ok = window.confirm(`Delete "${farm.name}"? This cannot be undone.`);
    if (!ok) return;
    setError('');
    setNotice('');
    try {
      await deleteFarm(farm.id);
      setNotice('Farm deleted.');
      if (editingId === farm.id) cancel();
      await load();
    } catch (err) {
      setError(getApiError(err, 'Could not delete farm.'));
    }
  }

  const totalArea = useMemo(() => {
    const acres = farms.filter(f => f.area?.unit === 'acre').reduce((s, f) => s + (Number(f.area?.value) || 0), 0);
    const hectares = farms.filter(f => f.area?.unit === 'hectare').reduce((s, f) => s + (Number(f.area?.value) || 0), 0);
    const parts = [];
    if (acres > 0) parts.push(`${acres.toFixed(2)} acre(s)`);
    if (hectares > 0) parts.push(`${hectares.toFixed(2)} hectare(s)`);
    return parts.length ? parts.join(' + ') : '0';
  }, [farms]);

  return (
    <div className="container section-pad">
      <PageHeader
        title="My Farms"
        subtitle="Register your farm plots with location and basic details. These details will be used for soil, weather, and crop recommendations."
        action={<button className="btn btn-agri" onClick={startAdd}>+ Add Farm</button>}
      />

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={notice} onClose={() => setNotice('')} />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="dashboard-card">
            <div className="metric-label">Registered Farms</div>
            <div className="metric">{farms.length}</div>
            <div className="text-muted small">Farms linked to your account.</div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="dashboard-card">
            <div className="metric-label">Total Area (as entered)</div>
            <div className="metric" style={{ fontSize: '1.6rem' }}>{totalArea}</div>
            <div className="text-muted small">Units are shown separately (acre/hectare) as entered.</div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="info-panel mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 mb-0">{editingId ? 'Edit Farm' : 'Add New Farm'}</h2>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={cancel}>Cancel</button>
          </div>
          <form onSubmit={onSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Farm name *</label>
                <input className="form-control" name="name" value={form.name} onChange={onChange} placeholder="e.g. North Field" required />
              </div>
              <div className="col-md-3">
                <label className="form-label">Area *</label>
                <input className="form-control" name="areaValue" type="number" min="0.01" step="0.01" value={form.areaValue} onChange={onChange} placeholder="e.g. 2.5" required />
              </div>
              <div className="col-md-3">
                <label className="form-label">Unit *</label>
                <select className="form-select" name="areaUnit" value={form.areaUnit} onChange={onChange}>
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Irrigation type *</label>
                <select className="form-select" name="irrigationType" value={form.irrigationType} onChange={onChange}>
                  <option value="rainfed">Rainfed</option>
                  <option value="canal">Canal</option>
                  <option value="borewell">Borewell</option>
                  <option value="drip">Drip</option>
                  <option value="sprinkler">Sprinkler</option>
                  <option value="mixed">Mixed</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Irrigation availability *</label>
                <select className="form-select" name="irrigationAvailability" value={form.irrigationAvailability} onChange={onChange}>
                  <option value="full">Full</option>
                  <option value="partial">Partial</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Farming type *</label>
                <select className="form-select" name="farmingType" value={form.farmingType} onChange={onChange}>
                  <option value="conventional">Conventional</option>
                  <option value="organic">Organic</option>
                  <option value="natural">Natural</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>

              <div className="col-12">
                <label className="form-label">Farm location (Andhra Pradesh / your farm) *</label>
                <LocationPicker latitude={form.latitude} longitude={form.longitude} onPick={onPick} />
                <div className="d-flex flex-wrap gap-2 mt-2 align-items-center">
                  <button type="button" className="btn btn-agri-outline btn-sm" onClick={useGps}>Use my GPS location</button>
                  <span className="small text-muted">Or click the map, or enter coordinates manually.</span>
                </div>
                {geoMsg && <div className="small mt-2 text-muted">{geoMsg}</div>}
              </div>

              <div className="col-md-4">
                <label className="form-label">Latitude *</label>
                <input className="form-control" name="latitude" type="number" step="0.000001" min="-90" max="90" value={form.latitude} onChange={(e) => { onChange(e); setForm((p)=>({...p, locationSource:'manual'})); }} placeholder="e.g. 16.5062" required />
              </div>
              <div className="col-md-4">
                <label className="form-label">Longitude *</label>
                <input className="form-control" name="longitude" type="number" step="0.000001" min="-180" max="180" value={form.longitude} onChange={(e) => { onChange(e); setForm((p)=>({...p, locationSource:'manual'})); }} placeholder="e.g. 80.6480" required />
              </div>
              <div className="col-md-4">
                <label className="form-label">Location source</label>
                <select className="form-select" name="locationSource" value={form.locationSource} onChange={onChange}>
                  <option value="map">Map pick</option>
                  <option value="gps">GPS</option>
                  <option value="manual">Manual entry</option>
                </select>
              </div>

              <div className="col-12">
                <label className="form-label">Address / landmark note (optional)</label>
                <input className="form-control" name="addressNote" value={form.addressNote} onChange={onChange} placeholder="Village / landmark (optional, for your reference)" maxLength={200} />
                <div className="form-text">Optional. Not auto-detected from coordinates (no reverse geocoding in this module).</div>
              </div>

              <div className="col-12 d-flex gap-2">
                <button type="submit" className="btn btn-agri" disabled={saving}>{saving ? 'Saving...' : (editingId ? 'Update Farm' : 'Save Farm')}</button>
                <button type="button" className="btn btn-outline-secondary" onClick={cancel} disabled={saving}>Cancel</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="info-panel">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 mb-0">Your farm plots</h2>
          <button className="btn btn-sm btn-agri-outline" onClick={load} disabled={loading}>Refresh</button>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading farms..." />
        ) : farms.length === 0 ? (
          <div className="placeholder-note">
            No farms added yet. Click <strong>+ Add Farm</strong> to register your first farm plot and location.
          </div>
        ) : (
          <div className="row g-3">
            {farms.map((farm) => (
              <div className="col-md-6 col-xl-4" key={farm.id}>
                <div className="dashboard-card h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h3 className="h6 mb-0" style={{ color: '#183f31', fontWeight: 700 }}>{farm.name}</h3>
                    <span className="badge text-bg-light border">{farm.area?.value} {farm.area?.unit}</span>
                  </div>
                  <div className="small text-muted mb-2">
                    <div><strong>Irrigation:</strong> {farm.irrigationType} ({farm.irrigationAvailability})</div>
                    <div><strong>Farming:</strong> {farm.farmingType}</div>
                    <div><strong>Location:</strong> {Number(farm.location?.latitude).toFixed(5)}, {Number(farm.location?.longitude).toFixed(5)}</div>
                    <div><strong>Source:</strong> {farm.locationSource}{farm.addressNote ? ` | ${farm.addressNote}` : ''}</div>
                  </div>
                  <div className="d-flex gap-2 mt-auto">
                    <button className="btn btn-sm btn-agri-outline" onClick={() => startEdit(farm)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(farm)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
