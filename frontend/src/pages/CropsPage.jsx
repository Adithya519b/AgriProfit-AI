import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { listCrops } from '../services/cropService';
import { getSeasonContext } from '../utils/seasonClient';

function getApiError(err, fallback) { return err?.response?.data?.message || fallback; }

export default function CropsPage() {
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [season, setSeason] = useState('');
  const [category, setCategory] = useState('');
  const seasonCtx = getSeasonContext();

  async function load() {
    setLoading(true); setError('');
    try {
      const params = {};
      if (season) params.season = season;
      if (category) params.category = category;
      const data = await listCrops(params);
      setCrops(data.crops || []);
    } catch (err) { setError(getApiError(err, 'Could not load crops.')); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [season, category]);

  return (
    <div className="container section-pad">
      <PageHeader title="Crop Catalog" subtitle="Andhra Pradesh-focused crop reference data (general ranges). Used later for rule-based suitability checks." />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="info-panel mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label">Season</label>
            <select className="form-select" value={season} onChange={e=>setSeason(e.target.value)}>
              <option value="">All seasons</option>
              <option value="kharif">Kharif (Vanakalam)</option>
              <option value="rabi">Rabi (Yasangi)</option>
              <option value="zaid">Zaid (Summer)</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label">Category</label>
            <select className="form-select" value={category} onChange={e=>setCategory(e.target.value)}>
              <option value="">All categories</option>
              {['cereal','pulse','oilseed','vegetable','spice'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-md-4 small text-muted">
            Current season (by date): <strong>{seasonCtx.currentSeason.name}</strong>. Upcoming: <strong>{seasonCtx.upcomingSeason.name}</strong>.
          </div>
        </div>
        <div className="small text-muted mt-2">Data quality: <strong>reference ranges</strong> (demo/academic). Verify with local ANGRAU advisories, district conditions, and soil/water tests before real decisions.</div>
      </div>

      {loading ? <LoadingSpinner message="Loading crops..." /> : (
        <div className="row g-3">
          {crops.map(crop => (
            <div className="col-md-6" key={crop.id}>
              <div className="dashboard-card h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <h3 className="h6 mb-1" style={{color:'#183f31', fontWeight:700}}>{crop.name}</h3>
                    <div className="small text-muted">{crop.scientificName} {crop.localNames?.te ? `| ${crop.localNames.te}` : ''}</div>
                  </div>
                  <span className="badge text-bg-light border text-capitalize">{crop.category}</span>
                </div>
                <div className="small mb-2"><strong>Seasons:</strong> {crop.seasons?.join(', ') || '-'} | <strong>Duration:</strong> {crop.durationDays?.min}-{crop.durationDays?.max} days</div>
                <div className="small mb-2"><strong>Soil pH:</strong> {crop.soil?.ph?.min}-{crop.soil?.ph?.max} | <strong>Water:</strong> {crop.waterRequirement?.level}</div>
                <div className="small mb-2"><strong>Temp:</strong> {crop.climate?.temperatureC?.min}-{crop.climate?.temperatureC?.max}°C | <strong>Rainfall:</strong> {crop.climate?.rainfallMm?.min}-{crop.climate?.rainfallMm?.max} mm</div>
                <div className="small mb-2"><strong>Yield range:</strong> {crop.yieldRange?.min}-{crop.yieldRange?.max} {crop.yieldRange?.unit} (reference)</div>
                <div className="small text-muted mb-2"><strong>Notes:</strong> {crop.suitabilityNotes}</div>
                <div className="small text-muted"><strong>Sources:</strong> {crop.sources?.slice(0,2).map(s=>s.title).join('; ')}</div>
              </div>
            </div>
          ))}
          {crops.length === 0 && <div className="col-12"><div className="placeholder-note">No crops found for this filter.</div></div>}
        </div>
      )}
    </div>
  );
}
