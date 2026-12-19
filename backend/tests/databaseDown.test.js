import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createAccountValues, get, post } from './helpers/client.js';

// This file connects to a port where nothing is running
before(async () => {
  await mongoose
    .connect('mongodb://127.0.0.1:1/creatorhub_test', { serverSelectionTimeoutMS: 200 })
    .catch(() => {});
});
after(() => mongoose.disconnect());

test('health endpoint reports that the database is not available', async () => {
  const response = await get(createApp(), '/health');

  assert.equal(response.status, 503);
  assert.equal(response.body.database, 'unavailable');
});

test('requests get a clear answer at once instead of hanging', { timeout: 2000 }, async () => {
  const response = await post(createApp(), '/auth/login', createAccountValues());

  assert.equal(response.status, 503);
  assert.equal(response.body.error.code, 'SERVICE_UNAVAILABLE');
});
