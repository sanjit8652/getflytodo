import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_getfly_todo_integration_tests_32chars';
process.env.JWT_EXPIRES_IN = '1d';

const { default: app } = await import('../src/app.js');

let mongo;
let server;
let baseUrl;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

describe('GetFly Personal To-Do API Integration Tests', () => {
  let userAToken;
  let userAId;
  let userBToken;
  let userBId;
  let userATaskId;

  before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('rejects unauthenticated and invalid-token requests', async () => {
    const unauthTasks = await request('/tasks');
    assert.equal(unauthTasks.status, 401);

    const unauthCreate = await request('/tasks', { method: 'POST', body: { title: 'Test' } });
    assert.equal(unauthCreate.status, 401);

    const unauthProfile = await request('/auth/me');
    assert.equal(unauthProfile.status, 401);

    const badToken = await request('/tasks', { token: 'invalid.jwt.token' });
    assert.equal(badToken.status, 401);
  });

  it('validates registration and registers two separate accounts without exposing passwords', async () => {
    const invalid1 = await request('/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123' }
    });
    assert.equal(invalid1.status, 400);

    const invalidEmpty = await request('/auth/register', { method: 'POST' });
    assert.equal(invalidEmpty.status, 400);

    const regA = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Johnson', email: 'alice@example.com', password: 'Password123!' }
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.data.token);
    assert.equal(regA.data.user.email, 'alice@example.com');
    assert.equal(regA.data.user.password, undefined);
    userAToken = regA.data.token;
    userAId = regA.data.user.id;

    const dup = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Duplicate', email: 'ALICE@example.com', password: 'Password123!' }
    });
    assert.equal(dup.status, 409);

    const regB = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Bob Smith', email: 'bob@example.com', password: 'Password456!' }
    });
    assert.equal(regB.status, 201);
    userBToken = regB.data.token;
    userBId = regB.data.user.id;
  });

  it('handles login validation, profile update, and password change', async () => {
    const badLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'WrongPassword' }
    });
    assert.equal(badLogin.status, 401);

    const me = await request('/auth/me', { token: userAToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.name, 'Alice Johnson');

    const badProfile = await request('/auth/profile', {
      method: 'PATCH',
      token: userAToken,
      body: { name: '   ' }
    });
    assert.equal(badProfile.status, 400);

    const updProfile = await request('/auth/profile', {
      method: 'PATCH',
      token: userAToken,
      body: { name: 'Alice M. Johnson' }
    });
    assert.equal(updProfile.status, 200);
    assert.equal(updProfile.data.user.name, 'Alice M. Johnson');

    const wrongCurrPw = await request('/auth/password', {
      method: 'PATCH',
      token: userAToken,
      body: { currentPassword: 'WrongPassword', newPassword: 'NewPassword123!' }
    });
    assert.equal(wrongCurrPw.status, 400);

    const okPw = await request('/auth/password', {
      method: 'PATCH',
      token: userAToken,
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword123!' }
    });
    assert.equal(okPw.status, 200);

    const oldPwLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'Password123!' }
    });
    assert.equal(oldPwLogin.status, 401);

    const newPwLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'NewPassword123!' }
    });
    assert.equal(newPwLogin.status, 200);
    userAToken = newPwLogin.data.token;
  });

  it('supports full task CRUD, validation, search, and status/priority filters', async () => {
    const missingTitle = await request('/tasks', {
      method: 'POST',
      token: userAToken,
      body: { description: 'No title here' }
    });
    assert.equal(missingTitle.status, 400);

    const badPriority = await request('/tasks', {
      method: 'POST',
      token: userAToken,
      body: { title: 'Task', priority: 'Urgent' }
    });
    assert.equal(badPriority.status, 400);

    const futureDate = new Date(Date.now() + 2 * 86400000).toISOString();
    const pastDate = new Date(Date.now() - 2 * 86400000).toISOString();

    // Attempt to spoof owner with user: userBId — backend must ignore and assign User A
    const created1 = await request('/tasks', {
      method: 'POST',
      token: userAToken,
      body: {
        user: userBId,
        title: 'Finish GetFly internship assignment',
        description: 'Verify CRUD and ownership checks',
        priority: 'High',
        dueAt: futureDate
      }
    });
    assert.equal(created1.status, 201);
    assert.equal(created1.data.task.user, userAId);
    userATaskId = created1.data.task._id;

    const created2 = await request('/tasks', {
      method: 'POST',
      token: userAToken,
      body: {
        title: 'Submit weekly report',
        description: 'Overdue admin item',
        priority: 'Low',
        dueAt: pastDate
      }
    });
    assert.equal(created2.status, 201);
    const overdueTaskId = created2.data.task._id;

    // Get single task
    const fetched = await request(`/tasks/${userATaskId}`, { token: userAToken });
    assert.equal(fetched.status, 200);
    assert.equal(fetched.data.task.title, 'Finish GetFly internship assignment');

    // Update task
    const updated = await request(`/tasks/${userATaskId}`, {
      method: 'PATCH',
      token: userAToken,
      body: { title: 'Finish GetFly assignment v2', priority: 'Medium', user: userBId }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.task.title, 'Finish GetFly assignment v2');
    assert.equal(updated.data.task.priority, 'Medium');
    assert.equal(updated.data.task.user, userAId);

    // Search & filter
    const searchRes = await request('/tasks?search=GetFly&priority=Medium', { token: userAToken });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.tasks.length, 1);

    const overdueRes = await request('/tasks?status=overdue', { token: userAToken });
    assert.equal(overdueRes.status, 200);
    assert.equal(overdueRes.data.tasks.length, 1);
    assert.equal(overdueRes.data.tasks[0]._id, overdueTaskId);

    const upcomingRes = await request('/tasks?status=upcoming', { token: userAToken });
    assert.equal(upcomingRes.status, 200);
    assert.equal(upcomingRes.data.tasks.length, 1);
    assert.equal(upcomingRes.data.tasks[0]._id, userATaskId);

    // Toggle complete & reopen
    const toggledOn = await request(`/tasks/${overdueTaskId}/toggle`, { method: 'PATCH', token: userAToken });
    assert.equal(toggledOn.status, 200);
    assert.equal(toggledOn.data.task.completed, true);
    assert.ok(toggledOn.data.task.completedAt);

    const completedRes = await request('/tasks?status=completed', { token: userAToken });
    assert.equal(completedRes.status, 200);
    assert.equal(completedRes.data.tasks.length, 1);

    const toggledOff = await request(`/tasks/${overdueTaskId}/toggle`, { method: 'PATCH', token: userAToken });
    assert.equal(toggledOff.status, 200);
    assert.equal(toggledOff.data.task.completed, false);
    assert.equal(toggledOff.data.task.completedAt, null);

    // Delete second task
    const deleted = await request(`/tasks/${overdueTaskId}`, { method: 'DELETE', token: userAToken });
    assert.equal(deleted.status, 200);

    const afterDelete = await request(`/tasks/${overdueTaskId}`, { token: userAToken });
    assert.equal(afterDelete.status, 404);
  });

  it('strictly enforces cross-user task ownership on every endpoint', async () => {
    // User B lists tasks — must NOT see User A's task
    const listB = await request('/tasks', { token: userBToken });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.tasks.length, 0);

    // User B attempts GET on User A's task ID
    const getOther = await request(`/tasks/${userATaskId}`, { token: userBToken });
    assert.equal(getOther.status, 404);

    // User B attempts PATCH on User A's task ID
    const patchOther = await request(`/tasks/${userATaskId}`, {
      method: 'PATCH',
      token: userBToken,
      body: { title: 'Hacked title', user: userBId }
    });
    assert.equal(patchOther.status, 404);

    // User B attempts toggle on User A's task ID
    const toggleOther = await request(`/tasks/${userATaskId}/toggle`, {
      method: 'PATCH',
      token: userBToken
    });
    assert.equal(toggleOther.status, 404);

    // User B attempts DELETE on User A's task ID
    const deleteOther = await request(`/tasks/${userATaskId}`, {
      method: 'DELETE',
      token: userBToken
    });
    assert.equal(deleteOther.status, 404);

    // Verify User A's task is completely unchanged
    const verifyA = await request(`/tasks/${userATaskId}`, { token: userAToken });
    assert.equal(verifyA.status, 200);
    assert.equal(verifyA.data.task.title, 'Finish GetFly assignment v2');
    assert.equal(verifyA.data.task.completed, false);
  });
});
