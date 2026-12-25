import api from './api';

export async function listSoilProfiles(farmId) {
  const res = await api.get('/soil-profiles', { params: farmId ? { farmId } : {} });
  return res.data;
}

export async function createSoilProfile(formData) {
  const res = await api.post('/soil-profiles', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data;
}

export async function updateSoilProfile(id, formData) {
  const res = await api.put(`/soil-profiles/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data;
}

export async function deleteSoilProfile(id) {
  const res = await api.delete(`/soil-profiles/${id}`);
  return res.data;
}

export async function downloadSoilReport(id, fallbackName = 'soil-report') {
  const res = await api.get(`/soil-profiles/${id}/report`, { responseType: 'blob' });
  const blob = new Blob([res.data]);
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  const disposition = res.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  a.href = url;
  a.download = match ? match[1] : fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
