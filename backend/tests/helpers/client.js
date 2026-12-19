import request from 'supertest';
import { env } from '../../src/config/env.js';

let userNumber = 0;

// Values for a new account that nobody else in this test file has
export function createAccountValues(changes = {}) {
  userNumber += 1;
  return {
    email: `user${userNumber}@example.com`,
    username: `user_${userNumber}`,
    displayName: `User ${userNumber}`,
    password: 'correct horse battery',
    ...changes,
  };
}

// Sends JSON like our frontend does
function send(method, app, path, body, { cookie = '', origin = env.frontendOrigin } = {}) {
  return request(app)[method](`/api/v1${path}`).set('Origin', origin).set('Cookie', cookie).send(body);
}

export const post = (...args) => send('post', ...args);
export const patch = (...args) => send('patch', ...args);
export const put = (app, path, options) => send('put', app, path, options?.body, options);
export const del = (app, path, options) => send('delete', app, path, options?.body, options);

// Uploads a file. The purpose comes after the file, which is the harder case.
export function upload(app, buffer, { purpose = 'avatar', cookie = '', filename = 'photo.png' } = {}) {
  return request(app)
    .post('/api/v1/media')
    .set('Origin', env.frontendOrigin)
    .set('Cookie', cookie)
    .attach('file', buffer, filename)
    .field('purpose', purpose);
}

// The smallest real PNG picture: one pixel
export const pngImage = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export function get(app, path, { cookie = '' } = {}) {
  return request(app).get(`/api/v1${path}`).set('Cookie', cookie);
}

// "creatorhub_session=abc; Path=/; HttpOnly" becomes "creatorhub_session=abc"
export function getCookie(response) {
  return response.headers['set-cookie']?.[0].split(';')[0] ?? '';
}

// Registers a new account and returns its values, cookie and public data
export async function registerAccount(app, changes) {
  const values = createAccountValues(changes);
  const response = await post(app, '/auth/register', values);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.text}`);
  }
  return { values, cookie: getCookie(response), user: response.body };
}
