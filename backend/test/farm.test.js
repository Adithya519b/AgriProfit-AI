process.env.JWT_SECRET = process.env.JWT_SECRET || 'module3-test-secret-at-least-32-chars';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Farm = require('../src/models/Farm');
const User = require('../src/models/User');
const app = require('../src/app');

const ownerId = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();
const owner = { _id: ownerId, name: 'Owner Farmer', email: 'owner@example.com', role: 'farmer', toSafeObject() { return { id: this._id, name: this.name, email: this.email, role: this.role }; } };
const other = { _id: otherId, name: 'Other Farmer', email: 'other@example.com', role: 'farmer', toSafeObject() { return { id: this._id, name: this.name, email: this.email, role: this.role }; } };

let farms = [];

function makeDoc(data) {
  const doc = {
    ...data,
    _id: data._id || new mongoose.Types.ObjectId(),
    location: data.location || { type: 'Point', coordinates: [80.6480, 16.5062] },
    createdAt: data.createdAt || new Date(),
    updatedAt: new Date(),
    async save() { const idx = farms.findIndex(f => f._id.toString() === this._id.toString()); if (idx >= 0) farms[idx] = this; return this; },
    toSafeObject() { return Farm.schema.methods.toSafeObject.call(this); },
  };
  return doc;
}

Farm.create = async function (data) { const doc = makeDoc(data); farms.push(doc); return doc; };
Farm.find = function (query) {
  const owner = query.owner?.toString();
  const result = farms.filter(f => f.owner.toString() === owner).sort((a,b)=>b.createdAt-a.createdAt);
  return { sort: async () => result };
};
Farm.findOne = async function (query) {
  return farms.find(f => f._id.toString() === query._id.toString() && f.owner.toString() === query.owner.toString()) || null;
};
Farm.findOneAndDelete = async function (query) {
  const idx = farms.findIndex(f => f._id.toString() === query._id.toString() && f.owner.toString() === query.owner.toString());
  if (idx === -1) return null;
  const [removed] = farms.splice(idx, 1);
  return removed;
};

User.findById = async function (id) {
  if (id.toString() === ownerId.toString()) return owner;
  if (id.toString() === otherId.toString()) return other;
  return null;
};

function tokenFor(user) { return jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' }); }
const ownerToken = tokenFor(owner);
const otherToken = tokenFor(other);

let server; let base;
async function request(method, path, body, token) {
  const res = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const payload = await res.json().catch(() => ({}));
  return { status: res.status, payload };
}

const validFarm = { name: 'Green Field', areaValue: 2.5, areaUnit: 'acre', irrigationType: 'canal', irrigationAvailability: 'full', farmingType: 'conventional', latitude: 16.5062, longitude: 80.6480, locationSource: 'map', addressNote: 'Near river' };

test.before(async () => { await new Promise((resolve) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; resolve(); }); }); });
test.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); });

test('rejects unauthenticated farm access', async () => {
  const res = await request('GET', '/api/farms');
  assert.equal(res.status, 401);
});

test('rejects invalid farm payload', async () => {
  const res = await request('POST', '/api/farms', { name: 'A', areaValue: -1, latitude: 200, longitude: 400, irrigationType: 'bad' }, ownerToken);
  assert.equal(res.status, 400);
  assert.equal(res.payload.success, false);
  assert.ok(res.payload.errors.length >= 3);
});

test('creates a farm for authenticated user', async () => {
  const res = await request('POST', '/api/farms', validFarm, ownerToken);
  assert.equal(res.status, 201);
  assert.equal(res.payload.farm.name, 'Green Field');
  assert.equal(res.payload.farm.area.value, 2.5);
  assert.equal(res.payload.farm.location.latitude, 16.5062);
  assert.equal(res.payload.farm.location.longitude, 80.6480);
  assert.equal(res.payload.farm.owner.toString(), ownerId.toString());
});

test('lists only owner farms', async () => {
  await request('POST', '/api/farms', { ...validFarm, name: 'Other Farm' }, otherToken);
  const res = await request('GET', '/api/farms', null, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.count, 1);
  assert.equal(res.payload.farms[0].name, 'Green Field');
});

test('gets a farm by id for owner', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('GET', `/api/farms/${id}`, null, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.farm.id.toString(), id.toString());
});

test('blocks other user from reading someone else farm', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('GET', `/api/farms/${id}`, null, otherToken);
  assert.equal(res.status, 404);
});

test('updates own farm', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('PUT', `/api/farms/${id}`, { ...validFarm, name: 'Updated Field', areaValue: 3, latitude: 17.0, longitude: 81.0 }, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.farm.name, 'Updated Field');
  assert.equal(res.payload.farm.area.value, 3);
  assert.equal(res.payload.farm.location.latitude, 17.0);
});

test('blocks other user from updating someone else farm', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('PUT', `/api/farms/${id}`, { ...validFarm, name: 'Hack' }, otherToken);
  assert.equal(res.status, 404);
});

test('blocks other user from deleting someone else farm', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('DELETE', `/api/farms/${id}`, null, otherToken);
  assert.equal(res.status, 404);
});

test('deletes own farm', async () => {
  const list = await request('GET', '/api/farms', null, ownerToken);
  const id = list.payload.farms[0].id;
  const res = await request('DELETE', `/api/farms/${id}`, null, ownerToken);
  assert.equal(res.status, 200);
  const after = await request('GET', '/api/farms', null, ownerToken);
  assert.equal(after.payload.count, 0);
});

test('rejects invalid farm id', async () => {
  const res = await request('GET', '/api/farms/not-an-id', null, ownerToken);
  assert.equal(res.status, 400);
});
