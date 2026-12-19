import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { post, registerAccount } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

// In its own file, because the limits count all requests of a file
useTestDatabase();
const app = createApp();

test('guessing a password is stopped for that account only', async () => {
  const { values: target } = await registerAccount(app);
  const { values: other } = await registerAccount(app);
  const guess = () => post(app, '/auth/login', { email: target.email, password: 'a wrong guess' });

  // Logging in correctly doesn't use up any tries
  assert.equal((await post(app, '/auth/login', target)).status, 200);

  for (let i = 0; i < 10; i += 1) {
    assert.equal((await guess()).status, 401);
  }
  const blocked = await guess();
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, 'TOO_MANY_REQUESTS');

  assert.equal((await post(app, '/auth/login', other)).status, 200);
});

test('one address can not send endless requests', async () => {
  const statuses = [];
  for (let i = 0; i < 50; i += 1) {
    statuses.push((await post(app, '/auth/register', {})).status);
  }
  assert.equal(statuses[0], 400);
  assert.equal(statuses.at(-1), 429);
});
