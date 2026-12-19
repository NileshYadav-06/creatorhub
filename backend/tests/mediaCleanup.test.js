import assert from 'node:assert/strict';
import { readdir, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { cleanUpMedia } from '../src/jobs/mediaCleanup.js';
import { Media } from '../src/models/Media.js';
import { Post } from '../src/models/Post.js';
import { createPost } from '../src/services/post.service.js';
import { createAccount } from './helpers/accounts.js';
import { del, post } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';
import { fileExists, getStorageKey, uploadForPost } from './helpers/media.js';

useTestDatabase();
const app = createApp();

const inTwoDays = () => Date.now() + 48 * 60 * 60 * 1000;

test('the cleanup deletes old unused files, and nothing else', async () => {
  const { cookie } = await createAccount();
  const unused = await uploadForPost(app, cookie);
  const used = await uploadForPost(app, cookie);
  await post(app, '/posts', { media: [used] }, { cookie });
  const unusedKey = await getStorageKey(unused.id);

  await cleanUpMedia(); // too new
  assert.equal(await fileExists(unusedKey), true);

  await cleanUpMedia(inTwoDays());
  assert.equal(await Media.countDocuments({ _id: unused.id }), 0);
  assert.equal(await fileExists(unusedKey), false);
  assert.equal(await fileExists(await getStorageKey(used.id)), true);
});

test('the cleanup finishes a removal that failed before', async () => {
  const { cookie } = await createAccount();
  const file = await uploadForPost(app, cookie);
  await Media.updateOne({ _id: file.id }, { status: 'deleting' });

  await cleanUpMedia();
  assert.equal(await Media.countDocuments({ _id: file.id }), 0);
});

test('publishing during the cleanup gives either a post with its file, or an error', async () => {
  const author = await createAccount();
  for (let i = 0; i < 15; i += 1) {
    const file = await uploadForPost(app, author.cookie);
    const storageKey = await getStorageKey(file.id);
    const [published] = await Promise.allSettled([
      createPost(author.document, { text: '', tags: [], media: [file] }),
      cleanUpMedia(inTwoDays()),
    ]);
    const isPublished = published.status === 'fulfilled';
    assert.equal(await fileExists(storageKey), isPublished);
    assert.equal(await Post.countDocuments({ 'media._id': file.id }), isPublished ? 1 : 0);
  }
});

test('old parts of broken uploads are deleted, running ones are not', async () => {
  const folder = path.join(env.storageFolder, 'temp');
  await writeFile(path.join(folder, 'old'), 'x');
  await writeFile(path.join(folder, 'running'), 'x');
  const longAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
  await utimes(path.join(folder, 'old'), longAgo, longAgo);

  await cleanUpMedia();
  const names = await readdir(folder);
  assert.ok(!names.includes('old'));
  assert.ok(names.includes('running'));
});

test('people can discard their own unused files only', async () => {
  const owner = await createAccount();
  const other = await createAccount();
  const file = await uploadForPost(app, owner.cookie);
  const storageKey = await getStorageKey(file.id);

  assert.equal((await del(app, `/media/${file.id}`, { cookie: other.cookie })).status, 404);
  assert.equal((await del(app, `/media/${file.id}`)).status, 401);
  assert.equal(await fileExists(storageKey), true);
  assert.equal((await del(app, `/media/${file.id}`, { cookie: owner.cookie })).status, 204);
  assert.equal(await Media.countDocuments({ _id: file.id }), 0);
  assert.equal(await fileExists(storageKey), false);

  const used = await uploadForPost(app, owner.cookie);
  await post(app, '/posts', { media: [used] }, { cookie: owner.cookie });
  assert.equal((await del(app, `/media/${used.id}`, { cookie: owner.cookie })).status, 404);
  assert.equal(await fileExists(await getStorageKey(used.id)), true);
  assert.equal((await del(app, '/media/nothing', { cookie: owner.cookie })).status, 404);
});
