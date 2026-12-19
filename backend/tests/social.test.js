import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { Block } from '../src/models/Block.js';
import { Follow } from '../src/models/Follow.js';
import { User } from '../src/models/User.js';
import { blockUser, follow } from '../src/services/social.service.js';
import { del, get, put, registerAccount } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

async function createAccounts(count) {
  const accounts = [];
  for (let i = 0; i < count; i += 1) {
    const { user, cookie } = await registerAccount(app);
    accounts.push({ ...user, cookie });
  }
  return accounts;
}

// Without the limits of the API, for tests that need many users
function createUsers(count, prefix) {
  return User.create(
    Array.from({ length: count }, (_, i) => ({
      email: `${prefix}${i}@example.com`,
      username: `${prefix}${i}`,
      displayName: `${prefix} ${i}`,
      passwordHash: 'x',
    })),
  );
}

async function getCounts(userId) {
  const { followerCount, followingCount } = await User.findById(userId);
  return { followerCount, followingCount };
}

function getNames(response) {
  return response.body.items.map((item) => item.username);
}

test('follow and unfollow change both counts, and repeating changes nothing', async () => {
  const [maya, sam] = await createAccounts(2);

  for (let i = 0; i < 2; i += 1) {
    const response = await put(app, `/users/${sam.username}/follow`, { cookie: maya.cookie });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { isFollowing: true, followerCount: 1 });
  }
  assert.deepEqual(await getCounts(maya.id), { followerCount: 0, followingCount: 1 });
  assert.equal((await get(app, `/users/${sam.username}`, { cookie: maya.cookie })).body.isFollowing, true);
  assert.equal((await get(app, `/users/${maya.username}`, { cookie: sam.cookie })).body.isFollowing, false);

  for (let i = 0; i < 2; i += 1) {
    const response = await del(app, `/users/${sam.username}/follow`, { cookie: maya.cookie });
    assert.deepEqual(response.body, { isFollowing: false, followerCount: 0 });
  }
  assert.deepEqual(await getCounts(maya.id), { followerCount: 0, followingCount: 0 });
});

test('nobody can follow or block themselves, and visitors can do neither', async () => {
  const [maya] = await createAccounts(1);
  for (const action of ['follow', 'block']) {
    assert.equal((await put(app, `/users/${maya.username}/${action}`, { cookie: maya.cookie })).status, 409);
    assert.equal((await put(app, `/users/${maya.username}/${action}`)).status, 401);
  }
  assert.deepEqual(await getCounts(maya.id), { followerCount: 0, followingCount: 0 });
});

test('20 clicks at the same time count as one follow', async () => {
  const [maya, sam] = await createAccounts(2);
  const clicks = Array.from({ length: 20 }, () => put(app, `/users/${sam.username}/follow`, { cookie: maya.cookie }));
  const responses = await Promise.all(clicks);

  assert.ok(responses.every((response) => response.status === 200));
  assert.deepEqual(await getCounts(sam.id), { followerCount: 1, followingCount: 0 });
  assert.equal(await Follow.countDocuments({ followingId: sam.id }), 1);
});

test('20 different people following at the same time are all counted', async () => {
  const [star] = await createUsers(1, 'star');
  const fans = await createUsers(20, 'fan');
  await Promise.all(fans.map((fan) => follow(fan, star.username)));

  assert.deepEqual(await getCounts(star.id), { followerCount: 20, followingCount: 0 });
});

test('lists come in pages without duplicates, even when someone follows in between', async () => {
  const [star] = await createUsers(1, 'listed');
  const fans = await createUsers(5, 'reader');
  for (const fan of fans) {
    await follow(fan, star.username);
  }

  const first = await get(app, `/users/${star.username}/followers?limit=3`);
  assert.deepEqual(getNames(first), ['reader4', 'reader3', 'reader2']);

  const [late] = await createUsers(1, 'late');
  await follow(late, star.username);

  const second = await get(app, `/users/${star.username}/followers?limit=3&cursor=${first.body.nextCursor}`);
  assert.deepEqual(getNames(second), ['reader1', 'reader0']);
  assert.equal(second.body.nextCursor, null);

  const following = await get(app, `/users/${fans[0].username}/following`);
  assert.deepEqual(getNames(following), [star.username]);
  assert.ok(!following.text.includes('@example.com'));

  for (const query of ['limit=0', 'limit=51', 'limit=x', 'cursor=x', 'cursor=x&cursor=y']) {
    assert.equal((await get(app, `/users/${star.username}/followers?${query}`)).status, 400, query);
  }
  // A database operator in the address is only an unknown name, and is ignored
  const operator = await get(app, `/users/${star.username}/followers?cursor[$ne]=x`);
  assert.deepEqual(getNames(operator), ['late0', 'reader4', 'reader3', 'reader2', 'reader1', 'reader0']);
});

test('a block ends follows in both directions and hides both people from each other', async () => {
  const [maya, sam, visitor] = await createAccounts(3);
  await put(app, `/users/${sam.username}/follow`, { cookie: maya.cookie });
  await put(app, `/users/${maya.username}/follow`, { cookie: sam.cookie });
  await put(app, `/users/${visitor.username}/follow`, { cookie: maya.cookie });
  await put(app, `/users/${visitor.username}/follow`, { cookie: sam.cookie });

  for (let i = 0; i < 2; i += 1) {
    assert.equal((await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie })).status, 204);
  }
  assert.deepEqual(await getCounts(maya.id), { followerCount: 0, followingCount: 1 });
  assert.deepEqual(await getCounts(sam.id), { followerCount: 0, followingCount: 1 });

  // For Sam, Maya looks like someone who doesn't exist
  const blockedView = await get(app, `/users/${maya.username}`, { cookie: sam.cookie });
  const unknownView = await get(app, '/users/nobody_here', { cookie: sam.cookie });
  assert.equal(blockedView.status, 404);
  assert.deepEqual(blockedView.body, unknownView.body);
  assert.equal((await put(app, `/users/${maya.username}/follow`, { cookie: sam.cookie })).status, 404);
  assert.equal((await get(app, `/users/${maya.username}/followers`, { cookie: sam.cookie })).status, 404);

  // Maya sees only the name, to be able to undo it
  const blockerView = await get(app, `/users/${sam.username}`, { cookie: maya.cookie });
  assert.equal(blockerView.body.isBlocked, true);
  assert.equal(blockerView.body.bio, undefined);
  assert.equal((await put(app, `/users/${sam.username}/follow`, { cookie: maya.cookie })).status, 404);

  // Neither finds the other in the list of a third person, but others find both
  const followersSeenWith = async (cookie) => getNames(await get(app, `/users/${visitor.username}/followers`, { cookie }));
  assert.deepEqual(await followersSeenWith(sam.cookie), [sam.username]);
  assert.deepEqual(await followersSeenWith(maya.cookie), [maya.username]);
  assert.deepEqual(await followersSeenWith(''), [sam.username, maya.username]);
});

test('the list of blocked people is private, and unblocking works', async () => {
  const [maya, sam] = await createAccounts(2);
  await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie });

  assert.deepEqual(getNames(await get(app, '/users/me/blocks', { cookie: maya.cookie })), [sam.username]);
  assert.deepEqual(getNames(await get(app, '/users/me/blocks', { cookie: sam.cookie })), []);
  assert.equal((await get(app, '/users/me/blocks')).status, 401);

  // Sam can't remove the block of Maya
  await del(app, `/users/${maya.username}/block`, { cookie: sam.cookie });
  assert.equal((await get(app, `/users/${maya.username}`, { cookie: sam.cookie })).status, 404);

  assert.equal((await del(app, `/users/${sam.username}/block`, { cookie: maya.cookie })).status, 204);
  assert.equal((await get(app, `/users/${maya.username}`, { cookie: sam.cookie })).status, 200);
});

test('following and blocking at the same moment never leaves a follow behind', async () => {
  const people = await createUsers(30, 'race');
  for (let i = 0; i < people.length; i += 2) {
    const [a, b] = [people[i], people[i + 1]];
    await Promise.allSettled([follow(a, b.username), blockUser(b, a.username)]);

    assert.equal(await Block.countDocuments({ blockerId: b._id }), 1);
    assert.equal(await Follow.countDocuments({ followerId: a._id }), 0);
    assert.deepEqual(await getCounts(a.id), { followerCount: 0, followingCount: 0 });
    assert.deepEqual(await getCounts(b.id), { followerCount: 0, followingCount: 0 });
  }
});
