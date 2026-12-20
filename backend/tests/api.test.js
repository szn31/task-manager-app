process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_value_that_is_long_enough_123';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const connectDB = require('../src/config/db');
const app = require('../src/app');

const user = { name: 'Test User', email: 'test@example.com', password: 'Passw0rdTest' };
let token;
let taskId;

before(async () => {
  await connectDB(env.mongoUriTest);
  await mongoose.connection.dropDatabase();
  await mongoose.model('User').init();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Authentication', () => {
  test('registers a new user and returns a JWT (no password leaked)', async () => {
    const res = await request(app).post('/api/auth/signup').send(user);
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, user.email);
    assert.equal(res.body.user.password, undefined);
  });

  test('rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/signup').send(user);
    assert.equal(res.status, 409);
  });

  test('rejects invalid signup input (bad email, weak password, missing name)', async () => {
    const res = await request(app).post('/api/auth/signup').send({ name: '', email: 'nope', password: 'short' });
    assert.equal(res.status, 400);
    assert.ok(res.body.details.email);
    assert.ok(res.body.details.password);
    assert.ok(res.body.details.name);
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    token = res.body.token;
  });

  test('rejects wrong password with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'WrongPass123' });
    assert.equal(res.status, 401);
  });

  test('GET /api/auth/me returns the current user with a valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, user.email);
  });
});

describe('Protected routes', () => {
  test('401 without a token', async () => {
    const res = await request(app).get('/api/tasks');
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'NO_TOKEN');
  });

  test('401 with a malformed token', async () => {
    const res = await request(app).get('/api/tasks').set('Authorization', 'Bearer abc.def.ghi');
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'TOKEN_INVALID');
  });

  test('401 TOKEN_EXPIRED with an expired token', async () => {
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    const expired = jwt.sign({ id: me.body.user._id }, env.jwtSecret, { expiresIn: -10 });
    const res = await request(app).get('/api/tasks').set('Authorization', `Bearer ${expired}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'TOKEN_EXPIRED');
  });
});

describe('Task CRUD', () => {
  const auth = () => ({ Authorization: `Bearer ${token}` });

  test('creates a task', async () => {
    const res = await request(app).post('/api/tasks').set(auth())
      .send({ title: 'Write report', description: 'Finish section 2', dueDate: '2026-12-31' });
    assert.equal(res.status, 201);
    assert.equal(res.body.task.title, 'Write report');
    assert.equal(res.body.task.isCompleted, false);
    taskId = res.body.task._id;
  });

  test('rejects a task with an empty title or bad date (validation)', async () => {
    const r1 = await request(app).post('/api/tasks').set(auth()).send({ title: '   ' });
    assert.equal(r1.status, 400);
    const r2 = await request(app).post('/api/tasks').set(auth()).send({ title: 'x', dueDate: 'not-a-date' });
    assert.equal(r2.status, 400);
    const r3 = await request(app).post('/api/tasks').set(auth()).send({ title: 'x'.repeat(101) });
    assert.equal(r3.status, 400);
  });

  test('lists tasks', async () => {
    const res = await request(app).get('/api/tasks').set(auth());
    assert.equal(res.status, 200);
    assert.equal(res.body.tasks.length, 1);
  });

  test('gets a single task', async () => {
    const res = await request(app).get(`/api/tasks/${taskId}`).set(auth());
    assert.equal(res.status, 200);
    assert.equal(res.body.task._id, taskId);
  });

  test('edits a task with PUT', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`).set(auth()).send({ title: 'Write final report', description: 'Updated' });
    assert.equal(res.status, 200);
    assert.equal(res.body.task.title, 'Write final report');
    assert.equal(res.body.task.description, 'Updated');
  });

  test('marks a task complete with PATCH and persists it', async () => {
    const res = await request(app).patch(`/api/tasks/${taskId}/complete`).set(auth()).send({ isCompleted: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.task.isCompleted, true);
    const check = await request(app).get(`/api/tasks/${taskId}`).set(auth());
    assert.equal(check.body.task.isCompleted, true);
  });

  test("another user cannot read, edit or delete this user's task", async () => {
    const other = await request(app).post('/api/auth/signup').send({ name: 'Other', email: 'other@example.com', password: 'Passw0rdOther' });
    const h = { Authorization: `Bearer ${other.body.token}` };
    assert.equal((await request(app).get(`/api/tasks/${taskId}`).set(h)).status, 404);
    assert.equal((await request(app).put(`/api/tasks/${taskId}`).set(h).send({ title: 'hack' })).status, 404);
    assert.equal((await request(app).delete(`/api/tasks/${taskId}`).set(h)).status, 404);
    assert.equal((await request(app).get('/api/tasks').set(h)).body.tasks.length, 0);
  });

  test('returns 400 for an invalid task id', async () => {
    const res = await request(app).get('/api/tasks/123').set(auth());
    assert.equal(res.status, 400);
  });

  test('deletes a task, then it is gone (404)', async () => {
    const del = await request(app).delete(`/api/tasks/${taskId}`).set(auth());
    assert.equal(del.status, 200);
    const again = await request(app).get(`/api/tasks/${taskId}`).set(auth());
    assert.equal(again.status, 404);
    assert.equal((await request(app).get('/api/tasks').set(auth())).body.tasks.length, 0);
  });

  test('malformed JSON body returns 400, unknown route returns 404', async () => {
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    assert.equal(bad.status, 400);
    assert.equal((await request(app).get('/api/nope')).status, 404);
  });
});
