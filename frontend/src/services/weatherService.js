import api from './api';

export async function getFarmWeather(farmId) {
  const res = await api.get(`/weather/farm/${farmId}`);
  return res.data;
}
