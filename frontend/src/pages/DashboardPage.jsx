import { useEffect, useState } from 'react';
import { getBackendHealth, getMlHealth } from '../services/healthService';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import AlertMessage from '../components/AlertMessage';

function StatusPill({ state }) {
  const map = {
    ok: { label: 'Healthy', cls: 'status-ok' },
    warn: { label: 'Check', cls: 'status-warn' },
    error: { label: 'Unavailable', cls: 'status-bad' },
    loading: { label: 'Checking...', cls: 'status-pending' },
  };
  const s = map[state] || map.loading;
  return <span className={`status-badge ${s.cls}`}>{s.label}</span>;
}

const menuItems = [
  { label: 'Overview', note: 'Active' },
  { label: 'My Farms', note: 'Module 3' },
  { label: 'Soil Analysis', note: 'Module 4' },
  { label: 'Weather', note: 'Module 5' },
  { label: 'Recommendations', note: 'Module 8-10' },
  { label: 'Market Prices', note: 'Module 7' },
];

function DashboardPage() {
  const { user } = useAuth();
  const [backend, setBackend] = useState({ state: 'loading', data: null, error: null });
  const [ml, setMl] = useState({ state: 'loading', data: null, error: null });
  const [loadError, setLoadError] = useState('');

  async function load() {
    setLoadError('');
    setBackend({ state: 'loading', data: null, error: null });
    setMl({ state: 'loading', data: null, error: null });

    const [b, m] = await Promise.allSettled([getBackendHealth(), getMlHealth()]);
    if (b.status === 'fulfilled') {
      const dbState = b.value?.database?.state;
      const normalized = b.value?.database?.configured ? (dbState === 'connected' ? 'ok' : 'warn') : 'warn';
      setBackend({ state: normalized, data: b.value, error: null });
    } else {
      const msg = b.reason?.message || 'Backend unreachable';
      setBackend({ state: 'error', data: null, error: msg });
      setLoadError('Could not reach backend service. Make sure it is running on port 5000.');
    }

    if (m.status === 'fulfilled') {
      setMl({ state: 'ok', data: m.value, error: null });
    } else {
      setMl({ state: 'error', data: null, error: m.reason?.message || 'ML service unreachable' });
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="container-fluid section-pad">
      <div className="container">
        <PageHeader
          title="Farmer Dashboard"
          subtitle="Manage your account and track AgriProfit AI services. Farm and recommendation modules will appear here as they are built."
          action={<button className="btn btn-agri-outline" onClick={load}>Refresh Status</button>}
        />

        <AlertMessage type="warning" message={loadError} onClose={() => setLoadError('')} />

        <div className="row g-3">
          <div className="col-lg-3">
            <div className="info-panel mb-3">
              <h2 className="h6 mb-3">Dashboard Menu</h2>
              <div className="d-flex flex-column gap-2">
                {menuItems.map((item) => (
                  <div key={item.label} className={`d-flex justify-content-between align-items-center p-2 rounded ${item.note === 'Active' ? 'bg-light border' : ''}`}>
                    <span className={item.note === 'Active' ? 'fw-semibold text-success' : 'text-muted'}>{item.label}</span>
                    <span className={`badge ${item.note === 'Active' ? 'text-bg-success' : 'text-bg-light border'}`}>{item.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="info-panel">
              <h2 className="h6 mb-3">My Profile</h2>
              <div className="small">
                <div className="mb-2"><span className="text-muted d-block">Name</span><strong>{user?.name || '-'}</strong></div>
                <div className="mb-2"><span className="text-muted d-block">Email</span><span>{user?.email || '-'}</span></div>
                <div className="mb-2"><span className="text-muted d-block">Phone</span><span>{user?.phone || 'Not provided'}</span></div>
                <div className="mb-0"><span className="text-muted d-block">Role</span><span className="text-capitalize">{user?.role || 'farmer'}</span></div>
              </div>
            </div>
          </div>

          <div className="col-lg-9">
            <div className="row g-3 mb-3">
              <div className="col-md-6 col-xl-4">
                <div className="status-card">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div className="status-label">Backend API</div>
                    <StatusPill state={backend.state} />
                  </div>
                  <div className="status-value">{backend.data?.service || 'agriprofit-backend'}</div>
                  <div className="text-muted small mt-1">{backend.error || (backend.data ? `Env: ${backend.data.environment}` : 'Checking connection...')}</div>
                </div>
              </div>
              <div className="col-md-6 col-xl-4">
                <div className="status-card">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div className="status-label">ML Service</div>
                    <StatusPill state={ml.state} />
                  </div>
                  <div className="status-value">{ml.data?.service || 'agriprofit-ml-service'}</div>
                  <div className="text-muted small mt-1">{ml.error || (ml.data ? `Model: ${ml.data.modelVersion}` : 'Checking connection...')}</div>
                </div>
              </div>
              <div className="col-md-6 col-xl-4">
                <div className="status-card">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div className="status-label">Database (Atlas)</div>
                    <StatusPill state={backend.data?.database?.configured ? (backend.data.database.state === 'connected' ? 'ok' : 'warn') : 'warn'} />
                  </div>
                  <div className="status-value">{backend.data?.database?.state || 'not checked'}</div>
                  <div className="text-muted small mt-1">
                    {backend.data?.database?.configured ? (backend.data.database.note || 'MongoDB configured') : 'MONGODB_URI not set'}
                  </div>
                </div>
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <div className="dashboard-card">
                  <div className="metric-label">Registered Farms</div>
                  <div className="metric">0</div>
                  <div className="text-muted small">Farm management comes in Module 3.</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="dashboard-card">
                  <div className="metric-label">Recommendations</div>
                  <div className="metric">0</div>
                  <div className="text-muted small">Recommendation engine comes in Modules 8-10.</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="dashboard-card">
                  <div className="metric-label">Market Updates</div>
                  <div className="metric">—</div>
                  <div className="text-muted small">Market intelligence comes in Module 7.</div>
                </div>
              </div>
            </div>

            <div className="info-panel">
              <h2>Getting started</h2>
              <div className="row g-2">
                {[
                  'Your account is active. Next, you will be able to add farm details (location, area, irrigation).',
                  'Soil and weather modules will use your farm location to provide context-aware inputs.',
                  'Crop recommendations will combine suitability, cost, market data, and risk with clear explanations.',
                  'No real agricultural predictions are shown yet. Data sources will be labeled in every module.',
                ].map((item) => (
                  <div className="col-md-6" key={item}>
                    <div className="placeholder-note">{item}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
