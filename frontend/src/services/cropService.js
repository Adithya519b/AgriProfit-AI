import api from './api';
export async function listCrops(params = {}) {
  const res = await api.get('/crops', { params });
  return res.data;
}
