import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { get, patch, registerAccount } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

test('visitors see a profile, but never the email or other private data', async () => {
  const { user, values } = await registerAccount(app);
  const response = await get(app, `/users/${user.username.toUpperCase()}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.displayName, values.displayName);
  assert.equal(response.body.followerCount, 0);
  assert.ok(!response.text.includes(values.email));
  assert.deepEqual(Object.keys(response.body).sort(), [
    'avatarId', 'bio', 'coverId', 'displayName', 'followerCount', 'followingCount',
    'isBlocked', 'isFollowing', 'isOwn', 'joinedAt', 'username', 'website',
  ]);
});

test('people edit their own profile, and missing fields stay the same', async () => {
  const { cookie, user, values } = await registerAccount(app);

  const first = await patch(app, '/users/me', { bio: ' Hello\r\n\r\n\r\n\r\nthere ', website: 'maya.example/me' }, { cookie });
  assert.equal(first.status, 200);
  assert.equal(first.body.bio, 'Hello\n\nthere');
  assert.equal(first.body.website, 'https://maya.example/me');
  assert.equal(first.body.displayName, values.displayName);

  await patch(app, '/users/me', { displayName: 'New name', website: '' }, { cookie });
  const profile = await get(app, `/users/${user.username}`, { cookie });
  assert.equal(profile.body.displayName, 'New name');
  assert.equal(profile.body.bio, 'Hello\n\nthere');
  assert.equal(profile.body.website, '');
  assert.equal(profile.body.isOwn, true);
});

test('protected fields can not be changed', async () => {
  const { cookie, user, values } = await registerAccount(app);
  const changes = { role: 'admin', followerCount: 5000, username: 'stolen', email: 'x@example.com', status: 'deleted' };
  assert.equal((await patch(app, '/users/me', changes, { cookie })).status, 200);

  const saved = await User.findById(user.id);
  assert.equal(saved.role, 'user');
  assert.equal(saved.followerCount, 0);
  assert.equal(saved.username, user.username);
  assert.equal(saved.email, values.email);
  assert.equal(saved.status, 'active');
});

test('there is no way to edit another profile, and visitors can not edit at all', async () => {
  const { cookie } = await registerAccount(app);
  const { user: other } = await registerAccount(app);

  assert.equal((await patch(app, `/users/${other.username}`, { bio: 'hacked' }, { cookie })).status, 404);
  assert.equal((await patch(app, '/users/me', { bio: 'hacked' })).status, 401);
  assert.equal((await User.findById(other.id)).bio, '');
});

test('dangerous or wrong values are refused', async () => {
  const { cookie } = await registerAccount(app);
  const badChanges = [
    { website: 'javascript:alert(1)' },
    { website: 'data:text/html,hi' },
    { website: 'https://user:secret@example.com' },
    { website: 'not a website' },
    { website: `https://example.com/${'x'.repeat(200)}` },
    { bio: 'x'.repeat(301) },
    { bio: 'null byte \0' },
    { displayName: '' },
    { displayName: null },
    { avatarId: 'abc' },
    { avatarId: { $ne: null } },
  ];
  for (const changes of badChanges) {
    const response = await patch(app, '/users/me', changes, { cookie });
    assert.equal(response.status, 400, `should refuse ${JSON.stringify(changes)}`);
    assert.deepEqual(Object.keys(response.body.error.fields), Object.keys(changes));
  }
});

test('unknown and suspended people look the same', async () => {
  const { user } = await registerAccount(app);
  await User.updateOne({ _id: user.id }, { status: 'suspended' });

  const suspended = await get(app, `/users/${user.username}`);
  const unknown = await get(app, '/users/nobody_here');
  assert.equal(suspended.status, 404);
  assert.deepEqual(suspended.body, unknown.body);
});
