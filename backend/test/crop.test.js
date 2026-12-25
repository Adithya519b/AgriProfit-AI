process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Crop = require('../src/models/Crop');
const app = require('../src/app');

const sample = [{ _id: new mongoose.Types.ObjectId(), name: 'Paddy (Rice)', category: 'cereal', seasons: ['kharif','rabi'], isActive: true, toSafeObject(){ return { id:this._id, name:this.name, category:this.category, seasons:this.seasons, isActive:this.isActive }; } }];
Crop.find = function (filter) { let r = sample.filter(c => (!filter.isActive || c.isActive) && (!filter.category || c.category===filter.category) && (!filter.seasons || c.seasons.includes(filter.seasons))); return { sort: async () => r }; };
Crop.findById = async function (id) { return sample.find(c => c._id.toString()===id.toString()) || null; };

let server; let base;
async function get(path){ const res = await fetch(`${base}${path}`); return { status: res.status, body: await res.json() }; }

test.before(async () => { await new Promise((resolve)=>{ server = app.listen(0, ()=>{ base=`http://127.0.0.1:${server.address().port}`; resolve(); }); }); });
test.after(async () => { await new Promise(r=>server.close(r)); await mongoose.disconnect(); });

test('lists crops', async () => { const r = await get('/api/crops'); assert.equal(r.status,200); assert.equal(r.body.success,true); assert.equal(r.body.count,1); });
test('filters by season', async () => { const r = await get('/api/crops?season=rabi'); assert.equal(r.status,200); assert.equal(r.body.count,1); });
test('returns 404 for unknown crop', async () => { const r = await get('/api/crops/000000000000000000000000'); assert.equal(r.status,404); });
