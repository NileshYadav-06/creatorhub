import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Router } from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { AppError } from '../src/lib/errors.js';

// A small router that fails in different ways
function createTestApp() {
  const apiRouter = Router();
  apiRouter.post('/echo', (req, res) => res.json(req.body));
  apiRouter.get('/expected', () => {
    throw new AppError(409, 'CONFLICT', 'Already taken', { username: 'This username is taken' });
  });
  apiRouter.get('/bug', async () => {
    throw new Error('secret database address');
  });
  return createApp({ apiRouter });
}

test('unknown route gives 404 in the standard format', async () => {
  const response = await request(createTestApp()).get('/api/v1/nothing-here');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

test('expected error keeps its status, code and fields', async () => {
  const response = await request(createTestApp()).get('/api/v1/expected');

  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'CONFLICT');
  assert.equal(response.body.error.fields.username, 'This username is taken');
});

test('a bug in an async route gives 500 without any details', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const response = await request(createTestApp()).get('/api/v1/bug');

  assert.equal(response.status, 500);
  assert.equal(response.body.error.code, 'INTERNAL_ERROR');
  assert.ok(!response.text.includes('secret'));
  assert.equal(log.mock.callCount(), 1);
});

test('changes are accepted only from our own frontend', async () => {
  const send = (origin) => {
    const post = request(createTestApp()).post('/api/v1/echo');
    if (origin) {
      post.set('Origin', origin);
    }
    return post.send({ hello: 'world' });
  };

  assert.equal((await send(env.frontendOrigin)).status, 200);
  assert.equal((await send('https://evil.example')).status, 403);
  assert.equal((await send(undefined)).body.error.code, 'FORBIDDEN_ORIGIN');
});

test('broken and too large JSON give clear errors', async () => {
  const send = (body) =>
    request(createTestApp())
      .post('/api/v1/echo')
      .set('Origin', env.frontendOrigin)
      .set('Content-Type', 'application/json')
      .send(body);

  const broken = await send('{ "name": ');
  assert.equal(broken.status, 400);
  assert.equal(broken.body.error.code, 'INVALID_JSON');

  const tooLarge = await send(JSON.stringify({ text: 'x'.repeat(200_000) }));
  assert.equal(tooLarge.status, 413);
  assert.equal(tooLarge.body.error.code, 'REQUEST_TOO_LARGE');
});
