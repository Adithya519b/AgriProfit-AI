import api from './api';

export async function registerUser(payload) {
  const res = await api.post('/auth/register', payload);
  return res.data;
}

export async function loginUser(payload) {
  const res = await api.post('/auth/login', payload);
  return res.data;
}

export async function getProfile() {
  const res = await api.get('/auth/profile');
  return res.data;
}

export async function forgotPassword(payload) {
  const res = await api.post('/auth/forgot-password', payload);
  return res.data;
}

export async function resetPassword(payload) {
  const res = await api.post('/auth/reset-password', payload);
  return res.data;
}
