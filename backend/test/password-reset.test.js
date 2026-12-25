process.env.JWT_SECRET = process.env.JWT_SECRET || 'reset-test-secret-at-least-32-chars';
process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../src/models/User');
const app = require('../src/app');

const users = [];
async function makeUser({ name='Reset User', email='reset@example.com', password='Pass1234' } = {}) {
  const hashed = await bcrypt.hash(password, 10);
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name, email, phone: '', role: 'farmer',
    password: hashed,
    passwordResetTokenHash: '',
    passwordResetExpires: null,
    createdAt: new Date(), updatedAt: new Date(),
    async save() {
      if (this.password && !String(this.password).startsWith('$2b$')) {
        this.password = await bcrypt.hash(this.password, 10);
      }
      return this;
    },
    async comparePassword(candidate) { return bcrypt.compare(candidate, this.password); },
    toSafeObject() { return { id: this._id, name: this.name, email: this.email, phone: this.phone, role: this.role }; },
  };
  users.push(user);
  return user;
}

User.findOne = function (query) {
  let found = null;
  if (query.email) {
    found = users.find(u => u.email === query.email) || null;
  } else if (query.passwordResetTokenHash) {
    found = users.find(u => u.passwordResetTokenHash === query.passwordResetTokenHash && u.passwordResetExpires && u.passwordResetExpires > query.passwordResetExpires.$gt) || null;
  }
  const q = Promise.resolve(found);
  q.select = async () => found;
  return q;
};
User.create = async function (data) { return makeUser(data); };

let server; let base;
async function request(method, path, body) {
  const res = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, payload: await res.json().catch(()=>({})) };
}

test.before(async () => { await new Promise((resolve) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; resolve(); }); }); });
test.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); });

test('forgot password returns generic success for unknown email', async () => {
  users.length = 0;
  const res = await request('POST', '/api/auth/forgot-password', { email: 'nouser@example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.payload.success, true);
  assert.match(res.payload.message, /If an account exists/);
  assert.equal(res.payload.devResetToken, undefined);
});

test('forgot password generates dev reset token for existing user', async () => {
  users.length = 0;
  await makeUser({ email: 'known@example.com', password: 'Pass1234' });
  const res = await request('POST', '/api/auth/forgot-password', { email: 'known@example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.payload.success, true);
  assert.ok(res.payload.devResetToken);
  assert.match(res.payload.devResetUrl, /reset-password\?token=/);
  const u = users.find(x => x.email === 'known@example.com');
  assert.ok(u.passwordResetTokenHash);
  assert.ok(u.passwordResetExpires > new Date());
});

test('reset password rejects invalid token', async () => {
  const res = await request('POST', '/api/auth/reset-password', { token: 'bad-token', password: 'Newpass123' });
  assert.equal(res.status, 400);
  assert.equal(res.payload.success, false);
});

test('reset password rejects weak password', async () => {
  const res = await request('POST', '/api/auth/reset-password', { token: 'sometoken', password: '123' });
  assert.equal(res.status, 400);
});

test('reset password works with valid token and allows login with new password', async () => {
  users.length = 0;
  await makeUser({ email: 'known@example.com', password: 'Pass1234' });
  const forgot = await request('POST', '/api/auth/forgot-password', { email: 'known@example.com' });
  const token = forgot.payload.devResetToken;
  const reset = await request('POST', '/api/auth/reset-password', { token, password: 'Newpass123' });
  assert.equal(reset.status, 200);
  assert.equal(reset.payload.success, true);

  const u = users.find(x => x.email === 'known@example.com');
  assert.equal(u.passwordResetTokenHash, '');
  assert.equal(u.passwordResetExpires, null);

  const oldLogin = await request('POST', '/api/auth/login', { email: 'known@example.com', password: 'Pass1234' });
  assert.equal(oldLogin.status, 401);
  const newLogin = await request('POST', '/api/auth/login', { email: 'known@example.com', password: 'Newpass123' });
  assert.equal(newLogin.status, 200);
  assert.equal(newLogin.payload.success, true);
});

test('reset token cannot be reused', async () => {
  users.length = 0;
  await makeUser({ email: 'known@example.com', password: 'Pass1234' });
  const forgot = await request('POST', '/api/auth/forgot-password', { email: 'known@example.com' });
  const token = forgot.payload.devResetToken;
  const first = await request('POST', '/api/auth/reset-password', { token, password: 'Again1234' });
  assert.equal(first.status, 200);
  const second = await request('POST', '/api/auth/reset-password', { token, password: 'Again12345' });
  assert.equal(second.status, 400);
});
