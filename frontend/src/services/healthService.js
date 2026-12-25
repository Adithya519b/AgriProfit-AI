import api from './api';

const ML_BASE = (import.meta.env.VITE_ML_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

export async function getBackendHealth() {
  const res = await api.get('/health');
  return res.data;
}

export async function getMlHealth() {
  const res = await fetch(`${ML_BASE}/health`);
  if (!res.ok) throw new Error(`ML health check failed (${res.status})`);
  return res.json();
}
