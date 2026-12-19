import assert from 'node:assert/strict';
import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Media } from '../src/models/Media.js';
import { User } from '../src/models/User.js';
import { get, patch, pngImage, put, registerAccount, upload } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

function fileExists(media) {
  return access(path.join(env.storageFolder, 'media', media.storageKey)).then(() => true, () => false);
}

async function createAvatar(account) {
  const { body } = await upload(app, pngImage, { cookie: account.cookie });
  const response = await patch(app, '/users/me', { avatarId: body.id }, { cookie: account.cookie });
  assert.equal(response.status, 200);
  return body.id;
}

test('an avatar can be uploaded, used, seen by visitors and replaced', async () => {
  const account = await registerAccount(app);
  const firstId = await createAvatar(account);
  const first = await Media.findById(firstId);

  const picture = await get(app, `/media/${firstId}`);
  assert.equal(picture.status, 200);
  assert.equal(picture.headers['content-type'], 'image/png');
  assert.equal(picture.headers['x-content-type-options'], 'nosniff');
  assert.match(picture.headers['cache-control'], /private/);
  assert.deepEqual(picture.body, pngImage);
  assert.equal((await get(app, `/users/${account.user.username}`)).body.avatarId, firstId);

  const secondId = await createAvatar(account);
  assert.equal((await get(app, `/media/${secondId}`)).status, 200);
  assert.equal((await get(app, `/media/${firstId}`)).status, 404);
  assert.equal(await fileExists(first), false); // the old file is really gone

  const second = await Media.findById(secondId);
  const removed = await patch(app, '/users/me', { avatarId: null }, { cookie: account.cookie });
  assert.equal(removed.body.avatarId, null);
  assert.equal(await fileExists(second), false);
});

test('only the owner sees a picture that is not used yet', async () => {
  const owner = await registerAccount(app);
  const other = await registerAccount(app);
  const { body } = await upload(app, pngImage, { cookie: owner.cookie });

  assert.equal((await get(app, `/media/${body.id}`, { cookie: owner.cookie })).status, 200);
  assert.equal((await get(app, `/media/${body.id}`, { cookie: other.cookie })).status, 404);
  assert.equal((await get(app, `/media/${body.id}`)).status, 404);
});

test("nobody can use someone else's picture, or a cover as an avatar", async () => {
  const owner = await registerAccount(app);
  const thief = await registerAccount(app);
  const { body: unused } = await upload(app, pngImage, { cookie: owner.cookie });
  const usedId = await createAvatar(owner);

  for (const avatarId of [unused.id, usedId]) {
    const response = await patch(app, '/users/me', { avatarId }, { cookie: thief.cookie });
    assert.equal(response.status, 400);
    assert.ok(response.body.error.fields.avatarId);
  }

  const { body: cover } = await upload(app, pngImage, { cookie: owner.cookie, purpose: 'cover' });
  const response = await patch(app, '/users/me', { avatarId: cover.id }, { cookie: owner.cookie });
  assert.equal(response.status, 400);
  // The failed change must not have removed the old avatar
  assert.equal((await get(app, `/media/${usedId}`)).status, 200);
});

test('files that only pretend to be pictures are refused', async () => {
  const { cookie } = await registerAccount(app);
  const fakes = [
    '<html><script>alert(1)</script></html>',
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    'GIF89a',
    'RIFF1234WAVE',
    '',
  ];
  for (const fake of fakes) {
    const response = await upload(app, Buffer.from(fake), { cookie, filename: 'photo.png' });
    assert.equal(response.status, 415, `should refuse ${JSON.stringify(fake)}`);
  }
});

test('too large files, wrong purposes and visitors are refused, and leave nothing behind', async () => {
  const { cookie } = await registerAccount(app);
  const before = await Media.countDocuments();

  const tooLarge = Buffer.concat([pngImage, Buffer.alloc(env.maxProfileImageMb * 1024 * 1024)]);
  const large = await upload(app, tooLarge, { cookie });
  assert.equal(large.status, 413);
  assert.equal(large.body.error.code, 'FILE_TOO_LARGE');

  assert.equal((await upload(app, pngImage, { cookie, purpose: 'virus' })).status, 400);
  assert.equal((await upload(app, pngImage)).status, 401);

  assert.equal(await Media.countDocuments(), before);
  // The temporary file is removed just after the answer, so give it a moment
  const temporaryFolder = path.join(env.storageFolder, 'temp');
  for (let i = 0; i < 50 && (await readdir(temporaryFolder)).length > 0; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.deepEqual(await readdir(temporaryFolder), []);
});

test('a path in the name of the file has no effect', async () => {
  const { cookie } = await registerAccount(app);
  const { body } = await upload(app, pngImage, { cookie, filename: '../../evil.png' });
  assert.match((await Media.findById(body.id)).storageKey, /^[0-9a-f-]{36}$/);
});

test('pictures of blocked and suspended people are hidden', async () => {
  const owner = await registerAccount(app);
  const other = await registerAccount(app);
  const id = await createAvatar(owner);

  assert.equal((await get(app, `/media/${id}`, { cookie: other.cookie })).status, 200);
  await put(app, `/users/${other.user.username}/block`, { cookie: owner.cookie });
  assert.equal((await get(app, `/media/${id}`, { cookie: other.cookie })).status, 404);

  await User.updateOne({ _id: owner.user.id }, { status: 'suspended' });
  assert.equal((await get(app, `/media/${id}`)).status, 404);
});

test('invalid ids give 404 and not a server error', async () => {
  for (const id of ['nothing', '..%2f..%2fpackage.json', '000000000000000000000000']) {
    assert.equal((await get(app, `/media/${id}`)).status, 404);
  }
});
