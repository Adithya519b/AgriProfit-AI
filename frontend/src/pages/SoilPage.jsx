import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { listFarms } from '../services/farmService';
import { listSoilProfiles, createSoilProfile, updateSoilProfile, deleteSoilProfile, downloadSoilReport } from '../services/soilService';

const EMPTY = { farmId: '', sampleDate: '', sourceType: 'manual', qualityLevel: 'farmer_reported', ph: '', nitrogen: '', phosphorus: '', potassium: '', organicCarbon: '', electricalConductivity: '', soilType: '', notes: '', report: null };

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join(' ');
  return data?.message || fallback;
}
function fmtDate(d) { if (!d) return '-'; const dt = new Date(d); return Number.isNaN(dt.getTime()) ? '-' : dt.toLocaleDateString(); }
function labelSource(v) { return ({ lab_report: 'Lab report', manual: 'Manual entry', estimated: 'Estimated', government_record: 'Government record', other: 'Other' }[v] || v); }
function labelQuality(v) { return ({ lab_verified: 'Lab verified', farmer_reported: 'Farmer reported', estimated: 'Estimated (not lab-verified)' }[v] || v); }
function qualityBadge(v) { if (v === 'lab_verified') return 'text-bg-success'; if (v === 'estimated') return 'text-bg-warning'; return 'text-bg-secondary'; }

export default function SoilPage() {
  const [farms, setFarms] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filterFarmId, setFilterFarmId] = useState('');

  async function loadFarms() {
    const data = await listFarms();
    const f = data.farms || [];
    setFarms(f);
    return f;
  }
  async function loadProfiles(farmId) {
    const data = await listSoilProfiles(farmId || undefined);
    setProfiles(data.soilProfiles || []);
  }
  async function loadAll(farmId = filterFarmId) {
    setLoading(true); setError('');
    try { const f = await loadFarms(); const useFarm = farmId && f.some(x=>x.id===farmId) ? farmId : ''; setFilterFarmId(useFarm); await loadProfiles(useFarm); }
    catch (err) { setError(getApiError(err, 'Could not load soil data.')); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadAll(''); }, []);

  function onChange(e) { const { name, value, files } = e.target; setForm(p => ({ ...p, [name]: files ? files[0] : value })); }
  function startAdd() { setEditingId(null); setForm({ ...EMPTY, farmId: filterFarmId || (farms[0]?.id || '') }); setShowForm(true); setNotice(''); setError(''); }
  function startEdit(p) {
    setEditingId(p.id);
    setForm({ farmId: p.farm || '', sampleDate: p.sampleDate ? String(p.sampleDate).slice(0,10) : '', sourceType: p.sourceType, qualityLevel: p.qualityLevel, ph: p.ph ?? '', nitrogen: p.nitrogen ?? '', phosphorus: p.phosphorus ?? '', potassium: p.potassium ?? '', organicCarbon: p.organicCarbon ?? '', electricalConductivity: p.electricalConductivity ?? '', soilType: p.soilType || '', notes: p.notes || '', report: null });
    setShowForm(true); setNotice(''); setError('');
  }
  function cancel() { setEditingId(null); setForm(EMPTY); setShowForm(false); }

  function validate() {
    if (!form.farmId) return 'Please select a farm.';
    if (!form.sourceType) return 'Source type is required.';
    if (!form.qualityLevel) return 'Quality level is required.';
    const nums = [['ph',0,14,'pH'],['nitrogen',0,100000,'Nitrogen'],['phosphorus',0,100000,'Phosphorus'],['potassium',0,100000,'Potassium'],['organicCarbon',0,100,'Organic carbon'],['electricalConductivity',0,1000,'EC']];
    for (const [k,min,max,label] of nums) {
      if (form[k] === '' || form[k] === null || form[k] === undefined) continue;
      const n = Number(form[k]); if (!Number.isFinite(n) || n < min || n > max) return `${label} must be between ${min} and ${max}.`;
    }
    const hasAny = ['ph','nitrogen','phosphorus','potassium','organicCarbon','electricalConductivity','soilType'].some(k => form[k] !== '' && form[k] !== null && form[k] !== undefined);
    if (!hasAny && !form.report) return 'Enter at least one soil value or attach a soil test report.';
    return '';
  }

  async function onSubmit(e) {
    e.preventDefault(); setError(''); setNotice('');
    const v = validate(); if (v) { setError(v); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      ['farmId','sampleDate','sourceType','qualityLevel','ph','nitrogen','phosphorus','potassium','organicCarbon','electricalConductivity','soilType','notes'].forEach(k => { if (form[k] !== '' && form[k] !== null && form[k] !== undefined) fd.append(k, form[k]); });
      if (form.report) fd.append('report', form.report);
      if (editingId) { await updateSoilProfile(editingId, fd); setNotice('Soil profile updated.'); }
      else { await createSoilProfile(fd); setNotice('Soil profile saved.'); }
      cancel(); await loadAll(filterFarmId);
    } catch (err) { setError(getApiError(err, 'Could not save soil profile.')); }
    finally { setSaving(false); }
  }

  async function onDelete(p) {
    if (!window.confirm('Delete this soil profile?')) return;
    setError(''); setNotice('');
    try { await deleteSoilProfile(p.id); setNotice('Soil profile deleted.'); if (editingId === p.id) cancel(); await loadAll(filterFarmId); }
    catch (err) { setError(getApiError(err, 'Could not delete soil profile.')); }
  }

  async function onFilterChange(e) {
    const v = e.target.value; setFilterFarmId(v); setLoading(true);
    try { await loadProfiles(v); } catch (err) { setError(getApiError(err, 'Could not load soil profiles.')); } finally { setLoading(false); }
  }

  const farmName = (id) => farms.find(f => f.id === id)?.name || 'Unknown farm';
  const selectedFarmName = filterFarmId ? farmName(filterFarmId) : 'All farms';

  return (
    <div className="container section-pad">
      <PageHeader
        title="Soil Analysis"
        subtitle="Record soil test values for each farm. Values are used later for crop suitability. Lab-measured and estimated values are labeled clearly."
        action={<button className="btn btn-agri" onClick={startAdd} disabled={farms.length === 0}>+ Add Soil Profile</button>}
      />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={notice} onClose={() => setNotice('')} />

      <div className="info-panel mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
            <label className="form-label">Filter by farm</label>
            <select className="form-select" value={filterFarmId} onChange={onFilterChange}>
              <option value="">All farms</option>
              {farms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="col-md-7">
            <div className="small text-muted">
              <strong>Data integrity:</strong> Enter only real soil test/manual values. Do not guess. Estimated values must be marked as "Estimated".
            </div>
          </div>
        </div>
      </div>

      {farms.length === 0 && !loading && (
        <div className="placeholder-note mb-3">Add a farm first in <strong>My Farms</strong>, then record its soil profile here.</div>
      )}

      {showForm && (
        <div className="info-panel mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 mb-0">{editingId ? 'Edit Soil Profile' : 'Add Soil Profile'}</h2>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={cancel}>Cancel</button>
          </div>
          <form onSubmit={onSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Farm *</label>
                <select className="form-select" name="farmId" value={form.farmId} onChange={onChange} required>
                  <option value="">Select farm</option>
                  {farms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Sample / record date</label>
                <input className="form-control" type="date" name="sampleDate" value={form.sampleDate} onChange={onChange} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Soil type (optional)</label>
                <input className="form-control" name="soilType" value={form.soilType} onChange={onChange} placeholder="e.g. Red loam" maxLength={60} />
              </div>

              <div className="col-md-6">
                <label className="form-label">Source type *</label>
                <select className="form-select" name="sourceType" value={form.sourceType} onChange={onChange}>
                  <option value="lab_report">Lab report</option>
                  <option value="manual">Manual entry</option>
                  <option value="government_record">Government record</option>
                  <option value="estimated">Estimated (not measured)</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Quality / confidence *</label>
                <select className="form-select" name="qualityLevel" value={form.qualityLevel} onChange={onChange}>
                  <option value="lab_verified">Lab verified</option>
                  <option value="farmer_reported">Farmer reported</option>
                  <option value="estimated">Estimated (not lab-verified)</option>
                </select>
                <div className="form-text">Choose "Estimated" only when value is not from a lab/test.</div>
              </div>

              <div className="col-12"><hr className="my-1" /><div className="small text-muted">Enter known values only. Leave unknown fields blank (do not guess). Units shown per field.</div></div>

              <div className="col-md-4">
                <label className="form-label">pH (0-14)</label>
                <input className="form-control" name="ph" type="number" step="0.1" min="0" max="14" value={form.ph} onChange={onChange} placeholder="e.g. 6.5" />
              </div>
              <div className="col-md-4">
                <label className="form-label">Nitrogen (N) (mg/kg)</label>
                <input className="form-control" name="nitrogen" type="number" step="0.01" min="0" value={form.nitrogen} onChange={onChange} placeholder="e.g. 120" />
              </div>
              <div className="col-md-4">
                <label className="form-label">Phosphorus (P) (mg/kg)</label>
                <input className="form-control" name="phosphorus" type="number" step="0.01" min="0" value={form.phosphorus} onChange={onChange} placeholder="e.g. 40" />
              </div>
              <div className="col-md-4">
                <label className="form-label">Potassium (K) (mg/kg)</label>
                <input className="form-control" name="potassium" type="number" step="0.01" min="0" value={form.potassium} onChange={onChange} placeholder="e.g. 80" />
              </div>
              <div className="col-md-4">
                <label className="form-label">Organic Carbon (%)</label>
                <input className="form-control" name="organicCarbon" type="number" step="0.01" min="0" max="100" value={form.organicCarbon} onChange={onChange} placeholder="e.g. 0.75" />
              </div>
              <div className="col-md-4">
                <label className="form-label">Electrical Conductivity (dS/m)</label>
                <input className="form-control" name="electricalConductivity" type="number" step="0.01" min="0" value={form.electricalConductivity} onChange={onChange} placeholder="e.g. 0.5" />
              </div>

              <div className="col-md-8">
                <label className="form-label">Notes (optional)</label>
                <input className="form-control" name="notes" value={form.notes} onChange={onChange} placeholder="Lab name / sample details / remarks" maxLength={500} />
              </div>
              <div className="col-md-4">
                <label className="form-label">Soil test report (PDF/image, optional)</label>
                <input className="form-control" type="file" name="report" accept=".pdf,image/*" onChange={onChange} />
                <div className="form-text">Max 5 MB. Stored locally on server.</div>
              </div>

              <div className="col-12 d-flex gap-2">
                <button type="submit" className="btn btn-agri" disabled={saving}>{saving ? 'Saving...' : (editingId ? 'Update Soil Profile' : 'Save Soil Profile')}</button>
                <button type="button" className="btn btn-outline-secondary" onClick={cancel} disabled={saving}>Cancel</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="info-panel">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 mb-0">Soil profiles ({selectedFarmName})</h2>
          <button className="btn btn-sm btn-agri-outline" onClick={() => loadAll(filterFarmId)} disabled={loading}>Refresh</button>
        </div>
        {loading ? <LoadingSpinner message="Loading soil profiles..." /> : profiles.length === 0 ? (
          <div className="placeholder-note">No soil profiles yet for this selection. Add one using real soil test/manual values.</div>
        ) : (
          <div className="row g-3">
            {profiles.map(p => (
              <div className="col-md-6" key={p.id}>
                <div className="dashboard-card h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h3 className="h6 mb-1" style={{ color: '#183f31', fontWeight: 700 }}>{p.farmName || farmName(p.farm)}</h3>
                      <div className="small text-muted">Sample: {fmtDate(p.sampleDate)} | Source: {labelSource(p.sourceType)}</div>
                    </div>
                    <span className={`badge ${qualityBadge(p.qualityLevel)}`}>{labelQuality(p.qualityLevel)}</span>
                  </div>
                  <div className="row g-2 small mb-2">
                    {[['pH','ph',''],['N (mg/kg)','nitrogen',''],['P (mg/kg)','phosphorus',''],['K (mg/kg)','potassium',''],['OC (%)','organicCarbon',''],['EC (dS/m)','electricalConductivity','']].map(([label,key]) => (
                      <div className="col-4" key={key}><span className="text-muted d-block">{label}</span><strong>{p[key] ?? '-'}</strong></div>
                    ))}
                  </div>
                  <div className="small text-muted mb-2">
                    {p.soilType ? <span><strong>Soil type:</strong> {p.soilType}. </span> : null}
                    {p.notes ? <span><strong>Notes:</strong> {p.notes}</span> : null}
                    {!p.soilType && !p.notes ? <span>No soil type/notes.</span> : null}
                  </div>
                  {p.reportFile ? (
                    <div className="small mb-2"><button type="button" className="btn btn-link p-0 small" onClick={() => downloadSoilReport(p.id, p.reportFile.originalName)}>View report ({p.reportFile.originalName})</button></div>
                  ) : <div className="small text-muted mb-2">No report file attached.</div>}
                  <div className="d-flex gap-2 mt-auto">
                    <button className="btn btn-sm btn-agri-outline" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(p)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 small text-muted">
        <strong>Note on geo-based soil estimates:</strong> No automatic GPS-based soil values are filled in this module. Regional soil datasets (e.g., ISRIC SoilGrids) were reviewed as possible future references; integration requires checking terms/rate limits and should only show clearly-labeled estimates (not lab measurements). 
      </div>
    </div>
  );
}
