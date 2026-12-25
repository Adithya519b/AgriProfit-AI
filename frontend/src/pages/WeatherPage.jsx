import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { listFarms } from '../services/farmService';
import { getFarmWeather } from '../services/weatherService';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map(e => e.message).join(' ');
  return data?.message || fallback;
}
function fmtDate(s) { if (!s) return '-'; const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString(); }
function shortDate(s) { if (!s) return ''; const d = new Date(s); if (Number.isNaN(d.getTime())) return s; return `${d.getDate()}/${d.getMonth()+1}`; }
function shortTime(s) { if (!s) return ''; const d = new Date(s); if (Number.isNaN(d.getTime())) return String(s).slice(11,16); return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }

export default function WeatherPage() {
  const [farms, setFarms] = useState([]);
  const [farmId, setFarmId] = useState('');
  const [loadingFarms, setLoadingFarms] = useState(true);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      setLoadingFarms(true);
      try {
        const res = await listFarms();
        const f = res.farms || [];
        setFarms(f);
        if (f.length > 0) setFarmId(f[0].id);
      } catch (err) { setError(getApiError(err, 'Could not load farms.')); }
      finally { setLoadingFarms(false); }
    })();
  }, []);

  async function loadWeather(id) {
    if (!id) return;
    setLoadingWeather(true); setError(''); setData(null);
    try { const res = await getFarmWeather(id); setData(res); }
    catch (err) { setError(getApiError(err, 'Could not load weather data.')); }
    finally { setLoadingWeather(false); }
  }

  useEffect(() => { if (farmId) loadWeather(farmId); }, [farmId]);

  const w = data?.weather;
  const season = data?.season;
  const hourly = (w?.hourlyNext24 || []).map(h => ({ ...h, label: shortTime(h.time) }));
  const daily = (w?.dailyForecast || []).map(d => ({ ...d, label: shortDate(d.date) }));
  const hist = (w?.historicalRecent || []).map(d => ({ ...d, label: shortDate(d.date) }));

  return (
    <div className="container section-pad">
      <PageHeader
        title="Weather Intelligence"
        subtitle="Location-based weather for your farm (current, 7-day forecast, recent 30-day history) with season context."
        action={<button className="btn btn-agri-outline" onClick={() => loadWeather(farmId)} disabled={!farmId || loadingWeather}>Refresh</button>}
      />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="info-panel mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
            <label className="form-label">Select farm</label>
            <select className="form-select" value={farmId} onChange={(e) => setFarmId(e.target.value)} disabled={loadingFarms}>
              {farms.length === 0 ? <option value="">No farms available</option> : farms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="col-md-7 small text-muted">
            {data?.farm ? <span>Location: <strong>{Number(data.farm.latitude).toFixed(5)}, {Number(data.farm.longitude).toFixed(5)}</strong> | Source: Open-Meteo | Fetched: {fmtDate(w?.meta?.fetchedAt)} {new Date(w?.meta?.fetchedAt || '').toLocaleTimeString()}</span> : 'Select a farm to load weather.'}
          </div>
        </div>
      </div>

      {loadingFarms && <LoadingSpinner message="Loading farms..." />}
      {!loadingFarms && farms.length === 0 && <div className="placeholder-note mb-3">Add a farm first in <strong>My Farms</strong> to view weather.</div>}
      {loadingWeather && <LoadingSpinner message="Fetching weather data..." />}

      {data && !loadingWeather && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <div className="dashboard-card h-100">
                <div className="metric-label">Current Season (by date)</div>
                <div className="h5 mb-1" style={{ color: '#183f31' }}>{season?.currentSeason?.name || '-'}</div>
                <div className="small text-muted mb-2">{season?.currentSeason?.description}</div>
                <div className="metric-label">Upcoming Season</div>
                <div className="fw-semibold">{season?.upcomingSeason?.name || '-'}</div>
                <div className="small text-muted mt-2">Date: {season?.currentDate} ({season?.month}). {season?.note}</div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="dashboard-card h-100">
                <div className="metric-label">Current Weather</div>
                {w?.current ? (
                  <div className="row g-2 mt-1 small">
                    <div className="col-6"><span className="text-muted d-block">Temperature</span><strong>{w.current.temperatureC ?? '-'} {w.current.units?.temperature || '°C'}</strong></div>
                    <div className="col-6"><span className="text-muted d-block">Humidity</span><strong>{w.current.humidityPercent ?? '-'}%</strong></div>
                    <div className="col-6"><span className="text-muted d-block">Rain / Precip</span><strong>{w.current.rainMm ?? '-'} / {w.current.precipitationMm ?? '-'} mm</strong></div>
                    <div className="col-6"><span className="text-muted d-block">Wind</span><strong>{w.current.windSpeedKmh ?? '-'} km/h</strong></div>
                    <div className="col-12 text-muted">Observed/model time: {w.current.time || '-'} ({w.meta?.timezone || 'local'})</div>
                  </div>
                ) : <div className="text-muted small mt-2">Current weather unavailable.</div>}
              </div>
            </div>
          </div>

          {w?.meta?.warnings?.length > 0 && <AlertMessage type="warning" message={`Some weather data unavailable: ${w.meta.warnings.join(' ')}`} />}

          <div className="info-panel mb-3">
            <h2 className="h6 mb-3">Next 24 Hours (temperature & rain probability)</h2>
            {hourly.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={hourly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis yAxisId="left" fontSize={11} />
                  <YAxis yAxisId="right" orientation="right" fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="temperatureC" name="Temp (°C)" stroke="#1f7a5a" dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="precipitationProbabilityPct" name="Rain prob (%)" stroke="#2b7bbb" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <div className="text-muted small">Hourly forecast unavailable.</div>}
          </div>

          <div className="info-panel mb-3">
            <h2 className="h6 mb-3">7-Day Forecast (daily)</h2>
            {daily.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={daily}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="precipitationMm" name="Precip (mm)" fill="#4aa3df" />
                  <Bar dataKey="tempMaxC" name="Max temp (°C)" fill="#e07a3f" />
                  <Bar dataKey="tempMinC" name="Min temp (°C)" fill="#4caf7d" />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="text-muted small">Daily forecast unavailable.</div>}
            <div className="small text-muted mt-2">Forecast is short-term model output (up to 7 days). It is <strong>not</strong> a full-season prediction.</div>
          </div>

          <div className="info-panel mb-3">
            <h2 className="h6 mb-3">Recent 30 Days (historical, Open-Meteo archive)</h2>
            {hist.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={hist}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis yAxisId="left" fontSize={11} />
                  <YAxis yAxisId="right" orientation="right" fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="tempMaxC" name="Max temp (°C)" stroke="#e07a3f" dot={false} />
                  <Line yAxisId="left" type="monotone" dataKey="tempMinC" name="Min temp (°C)" stroke="#4caf7d" dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="rainMm" name="Rain (mm)" stroke="#2b7bbb" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <div className="text-muted small">Historical data unavailable.</div>}
            <div className="small text-muted mt-2">Historical values are past archive/reanalysis data from Open-Meteo (not forecasts).</div>
          </div>

          <div className="small text-muted">
            <strong>Source:</strong> <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a> (CC BY 4.0). Data provided "as is" without warranty. No API key used (free non-commercial tier).
            {w?.meta?.cached ? <span> | Showing cached response (short-term cache to reduce API calls).</span> : null}
          </div>
        </>
      )}
    </div>
  );
}
