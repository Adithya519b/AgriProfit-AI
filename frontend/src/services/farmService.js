import api from './api';

export async function listFarms() {
  const res = await api.get('/farms');
  return res.data;
}

export async function createFarm(payload) {
  const res = await api.post('/farms', payload);
  return res.data;
}

export async function updateFarm(id, payload) {
  const res = await api.put(`/farms/${id}`, payload);
  return res.data;
}

export async function deleteFarm(id) {
  const res = await api.delete(`/farms/${id}`);
  return res.data;
}
