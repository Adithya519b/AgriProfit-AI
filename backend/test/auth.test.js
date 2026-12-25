process.env.JWT_SECRET = process.env.JWT_SECRET || 'module2-test-secret-at-least-32-chars';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || '';

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const app = require('../src/app');

const users = new Map();
const uniqueEmail = 'test.farmer.' + Date.now() + '@example.com';

User.findOne = function (query) {
  const email = query.email;
  const found = users.get(email) || null;
  return Object.assign(Promise.resolve(found), { select: async () => found });
};

User.findById = async function (id) {
  for (const user of users.values()) {
    if (user._id.toString() === id.toString()) return user;
  }
  return null;
};

User.create = async function (data) {
  const hashed = await bcrypt.hash(data.password, 10);
  const user = new User({ ...data, password: hashed });
  user._id = new mongoose.Types.ObjectId();
  users.set(user.email, user);
  return user;
};

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

async function request(method, path, body, headers = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

test('registration validation rejects invalid input', async () => {
  const res = await request('POST', '/api/auth/register', { name: 'A', email: 'bad-email', password: '123' });
  assert.equal(res.status, 400);
  assert.equal(res.payload.success, false);
  assert.ok(res.payload.errors.length >= 3);
});

test('valid registration returns token and safe user', async () => {
  const res = await request('POST', '/api/auth/register', {
    name: 'Test Farmer',
    email: uniqueEmail,
    phone: '9876543210',
    password: 'Pass1234',
  });
  assert.equal(res.status, 201);
  assert.equal(res.payload.success, true);
  assert.ok(res.payload.token);
  assert.equal(res.payload.user.email, uniqueEmail);
  assert.equal(res.payload.user.password, undefined);
});

test('duplicate registration returns 409', async () => {
  const res = await request('POST', '/api/auth/register', {
    name: 'Other Farmer',
    email: uniqueEmail,
    password: 'Pass1234',
  });
  assert.equal(res.status, 409);
});

test('login succeeds with correct password', async () => {
  const res = await request('POST', '/api/auth/login', { email: uniqueEmail, password: 'Pass1234' });
  assert.equal(res.status, 200);
  assert.ok(res.payload.token);
});

test('login fails with incorrect password', async () => {
  const res = await request('POST', '/api/auth/login', { email: uniqueEmail, password: 'Wrong1234' });
  assert.equal(res.status, 401);
});

test('protected profile rejects missing token', async () => {
  const res = await request('GET', '/api/auth/profile');
  assert.equal(res.status, 401);
});

test('protected profile rejects invalid token', async () => {
  const res = await request('GET', '/api/auth/profile', null, { Authorization: 'Bearer invalid.token.here' });
  assert.equal(res.status, 401);
});

test('protected profile rejects expired token', async () => {
  const expired = jwt.sign({ sub: '000000000000000000000000' }, process.env.JWT_SECRET, { expiresIn: '-1s' });
  const res = await request('GET', '/api/auth/profile', null, { Authorization: `Bearer ${expired}` });
  assert.equal(res.status, 401);
  assert.match(res.payload.message, /expired/i);
});

test('protected profile returns user for valid token', async () => {
  const login = await request('POST', '/api/auth/login', { email: uniqueEmail, password: 'Pass1234' });
  const res = await request('GET', '/api/auth/profile', null, { Authorization: `Bearer ${login.payload.token}` });
  assert.equal(res.status, 200);
  assert.equal(res.payload.user.email, uniqueEmail);
});

