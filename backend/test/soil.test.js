process.env.JWT_SECRET = process.env.JWT_SECRET || 'module4-test-secret-at-least-32-chars';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const SoilProfile = require('../src/models/SoilProfile');
const Farm = require('../src/models/Farm');
const User = require('../src/models/User');
const app = require('../src/app');

const ownerId = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();
const farmId = new mongoose.Types.ObjectId();
const otherFarmId = new mongoose.Types.ObjectId();

const owner = { _id: ownerId, role: 'farmer', email: 'o@example.com' };
const other = { _id: otherId, role: 'farmer', email: 'x@example.com' };

User.findById = async function (id) {
  if (id.toString() === ownerId.toString()) return owner;
  if (id.toString() === otherId.toString()) return other;
  return null;
};

const farms = [
  { _id: farmId, owner: ownerId, name: 'Owner Farm' },
  { _id: otherFarmId, owner: otherId, name: 'Other Farm' },
];
Farm.findOne = async function (query) {
  return farms.find(f => f._id.toString() === query._id.toString() && f.owner.toString() === query.owner.toString()) || null;
};

let profiles = [];
function makeDoc(data) {
  const doc = {
    ...data,
    _id: data._id || new mongoose.Types.ObjectId(),
    createdAt: data.createdAt || new Date(),
    updatedAt: new Date(),
    reportFile: data.reportFile || {},
    async save() { const idx = profiles.findIndex(p => p._id.toString() === this._id.toString()); if (idx >= 0) profiles[idx] = this; else profiles.push(this); return this; },
    toSafeObject() { return SoilProfile.schema.methods.toSafeObject.call(this); },
  };
  return doc;
}
SoilProfile.create = async function (data) { const doc = makeDoc(data); profiles.push(doc); return doc; };
SoilProfile.find = function (query) {
  let result = profiles.filter(p => p.owner.toString() === query.owner.toString());
  if (query.farm) result = result.filter(p => p.farm.toString() === query.farm.toString());
  return { sort: () => ({ populate: async () => result.map(p => ({ ...p, farm: farms.find(f=>f._id.toString()===p.farm.toString()) || p.farm, toSafeObject: p.toSafeObject.bind(p) })) }) };
};
SoilProfile.findOne = function (query) {
  const exec = async () => {
    const found = profiles.find(p => p._id.toString() === query._id.toString() && p.owner.toString() === query.owner.toString()) || null;
    if (!found) return null;
    return {
      ...found,
      farm: farms.find(f=>f._id.toString()===found.farm.toString()) || found.farm,
      save: async function () { Object.assign(found, this); const idx = profiles.findIndex(p=>p._id.toString()===found._id.toString()); if (idx>=0) profiles[idx]=found; return this; },
      toSafeObject: found.toSafeObject.bind(found),
      get reportFile() { return found.reportFile; },
      set reportFile(v) { found.reportFile = v; },
    };
  };
  return { populate: () => ({ then: (r,j)=>exec().then(r,j), catch: (j)=>exec().catch(j) }), then: (r,j)=>exec().then(r,j), catch: (j)=>exec().catch(j) };
};
SoilProfile.findOneAndDelete = async function (query) {
  const idx = profiles.findIndex(p => p._id.toString() === query._id.toString() && p.owner.toString() === query.owner.toString());
  if (idx === -1) return null;
  const [removed] = profiles.splice(idx, 1);
  return removed;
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

const valid = { farmId: farmId.toString(), sourceType: 'manual', qualityLevel: 'farmer_reported', ph: 6.5, nitrogen: 120, phosphorus: 40, potassium: 80, organicCarbon: 0.8, electricalConductivity: 0.5, soilType: 'Loam', notes: 'Sample note' };

test.before(async () => { await new Promise((resolve) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; resolve(); }); }); });
test.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); });

test('rejects unauthenticated soil access', async () => {
  const res = await request('GET', '/api/soil-profiles');
  assert.equal(res.status, 401);
});

test('rejects invalid soil payload', async () => {
  const res = await request('POST', '/api/soil-profiles', { farmId: farmId.toString(), sourceType: 'bad', qualityLevel: 'bad', ph: 20, nitrogen: -1 }, ownerToken);
  assert.equal(res.status, 400);
  assert.ok(res.payload.errors.length >= 3);
});

test('rejects soil profile for farm not owned', async () => {
  const res = await request('POST', '/api/soil-profiles', { ...valid, farmId: otherFarmId.toString() }, ownerToken);
  assert.equal(res.status, 404);
});

test('creates soil profile for owned farm', async () => {
  const res = await request('POST', '/api/soil-profiles', valid, ownerToken);
  assert.equal(res.status, 201);
  assert.equal(res.payload.success, true);
  assert.equal(res.payload.soilProfile.ph, 6.5);
  assert.equal(res.payload.soilProfile.farm.toString(), farmId.toString());
});

test('lists own soil profiles', async () => {
  const res = await request('GET', `/api/soil-profiles?farmId=${farmId}`, null, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.count, 1);
  assert.equal(res.payload.soilProfiles[0].soilType, 'Loam');
});

test('blocks other user from reading soil profile', async () => {
  const list = await request('GET', '/api/soil-profiles', null, ownerToken);
  const id = list.payload.soilProfiles[0].id;
  const res = await request('GET', `/api/soil-profiles/${id}`, null, otherToken);
  assert.equal(res.status, 404);
});

test('updates own soil profile', async () => {
  const list = await request('GET', '/api/soil-profiles', null, ownerToken);
  const id = list.payload.soilProfiles[0].id;
  const res = await request('PUT', `/api/soil-profiles/${id}`, { ...valid, ph: 7.0, nitrogen: 150, soilType: 'Clay' }, ownerToken);
  assert.equal(res.status, 200);
  assert.equal(res.payload.soilProfile.ph, 7.0);
  assert.equal(res.payload.soilProfile.soilType, 'Clay');
});

test('deletes own soil profile', async () => {
  const list = await request('GET', '/api/soil-profiles', null, ownerToken);
  const id = list.payload.soilProfiles[0].id;
  const res = await request('DELETE', `/api/soil-profiles/${id}`, null, ownerToken);
  assert.equal(res.status, 200);
  const after = await request('GET', '/api/soil-profiles', null, ownerToken);
  assert.equal(after.payload.count, 0);
});

test('accepts missing optional soil values (partial data)', async () => {
  const res = await request('POST', '/api/soil-profiles', { farmId: farmId.toString(), sourceType: 'estimated', qualityLevel: 'estimated', ph: 6.8 }, ownerToken);
  assert.equal(res.status, 201);
  assert.equal(res.payload.soilProfile.nitrogen, null);
  assert.equal(res.payload.soilProfile.qualityLevel, 'estimated');
});
