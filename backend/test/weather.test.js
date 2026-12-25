process.env.JWT_SECRET = process.env.JWT_SECRET || 'module5-test-secret-at-least-32-chars';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const axios = require('axios');
const Farm = require('../src/models/Farm');
const User = require('../src/models/User');
const WeatherRecord = require('../src/models/WeatherRecord');
const { clearWeatherCache } = require('../src/services/weatherService');
const app = require('../src/app');

const ownerId = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();
const farmId = new mongoose.Types.ObjectId();
const farmNoLocId = new mongoose.Types.ObjectId();

const owner = { _id: ownerId, role: 'farmer', email: 'o@example.com' };
const other = { _id: otherId, role: 'farmer', email: 'x@example.com' };
User.findById = async function (id) {
  if (id.toString() === ownerId.toString()) return owner;
  if (id.toString() === otherId.toString()) return other;
  return null;
};

const farms = [
  { _id: farmId, owner: ownerId, name: 'Farm A', location: { type: 'Point', coordinates: [80.6480, 16.5062] } },
  { _id: farmNoLocId, owner: ownerId, name: 'Farm B', location: { type: 'Point', coordinates: [] } },
];
Farm.findOne = async function (query) {
  return farms.find(f => f._id.toString() === query._id.toString() && f.owner.toString() === query.owner.toString()) || null;
};

const saved = [];
WeatherRecord.create = async function (doc) { saved.push(doc); return doc; };
WeatherRecord.findOne = function () { return { sort: async () => saved[saved.length-1] || null }; };

function tokenFor(user) { return jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' }); }
const ownerToken = tokenFor(owner);
const otherToken = tokenFor(other);

let server; let base;
async function request(method, path, token) {
  const res = await fetch(`${base}${path}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const payload = await res.json().catch(() => ({}));
  return { status: res.status, payload };
}

const originalGet = axios.get;
function mockAxiosSuccess() {
  axios.get = async (url) => {
    if (url.includes('archive-api')) {
      return { data: { daily: { time: ['2026-11-01','2026-11-02'], temperature_2m_max: [31,32], temperature_2m_min: [22,23], precipitation_sum: [0,5], rain_sum: [0,5] }, timezone: 'Asia/Kolkata' } };
    }
    return { data: {
      current: { time: '2026-12-25T06:00', temperature_2m: 28, relative_humidity_2m: 70, precipitation: 0, rain: 0, wind_speed_10m: 10, weather_code: 1 },
      current_units: { temperature_2m: '°C' },
      hourly: { time: ['2026-12-25T06:00','2026-12-25T07:00'], temperature_2m: [28,29], precipitation_probability: [10,20], precipitation: [0,0], rain: [0,0], relative_humidity_2m: [70,68] },
      daily: { time: ['2026-12-25','2026-12-26'], weather_code: [1,2], temperature_2m_max: [31,32], temperature_2m_min: [22,23], precipitation_sum: [0,2], rain_sum: [0,2], precipitation_probability_max: [10,40], wind_speed_10m_max: [12,14] },
      timezone: 'Asia/Kolkata'
    } };
  };
}

function mockAxiosFail() { axios.get = async () => { throw new Error('network down'); }; }

test.before(async () => { await new Promise((resolve) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; resolve(); }); }); });
test.after(async () => { axios.get = originalGet; await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); });
test.beforeEach(() => { clearWeatherCache(); mockAxiosSuccess(); saved.length = 0; });

test('rejects unauthenticated weather request', async () => {
  const res = await request('GET', `/api/weather/farm/${farmId}`);
  assert.equal(res.status, 401);
});

test('rejects invalid farm id', async () => {
  const res = await request('GET', '/api/weather/farm/bad-id', ownerToken);
  assert.equal(res.status, 400);
});

test('returns 404 for farm not owned', async () => {
  const res = await request('GET', `/api/weather/farm/${farmId}`, otherToken);
  assert.equal(res.status, 404);
});

test('returns weather and season context for owned farm', async () => {
  const res = await request('GET', `/api/weather/farm/${farmId}`, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.success, true);
  assert.equal(res.payload.farm.name, 'Farm A');
  assert.ok(res.payload.season.currentSeason.key);
  assert.ok(res.payload.season.upcomingSeason.key);
  assert.equal(res.payload.weather.current.temperatureC, 28);
  assert.equal(res.payload.weather.dailyForecast.length, 2);
  assert.equal(res.payload.weather.historicalRecent.length, 2);
  assert.equal(res.payload.weather.meta.source.name, 'Open-Meteo');
});

test('returns 400 when farm has no coordinates', async () => {
  const res = await request('GET', `/api/weather/farm/${farmNoLocId}`, ownerToken);
  assert.equal(res.status, 400);
});

test('returns 503 when weather provider fails and no cache/record', async () => {
  mockAxiosFail();
  const res = await request('GET', `/api/weather/farm/${farmId}`, ownerToken);
  assert.equal(res.status, 503);
  assert.equal(res.payload.success, false);
});

test('uses cached weather on repeated request', async () => {
  let calls = 0;
  const real = axios.get;
  axios.get = async (url) => { calls++; return real(url); };
  const r1 = await request('GET', `/api/weather/farm/${farmId}`, ownerToken);
  const r2 = await request('GET', `/api/weather/farm/${farmId}`, ownerToken);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(r2.payload.weather.meta.cached, true);
  assert.ok(calls <= 2); // forecast+historical only once
});
