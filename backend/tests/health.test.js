import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { get } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

test('health endpoint checks the API and the database', async () => {
  const response = await get(createApp(), '/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
  assert.equal(response.body.database, 'ok');
  assert.equal(typeof response.body.uptimeSeconds, 'number');
});

test('answers have security headers, are not cached and hide Express', async () => {
  const { headers } = await get(createApp(), '/health');

  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal(headers['cache-control'], 'no-store');
  assert.equal(headers['x-powered-by'], undefined);
});
