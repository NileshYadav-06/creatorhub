import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { Community } from '../src/models/Community.js';
import { CommunityMember } from '../src/models/CommunityMember.js';
import { User } from '../src/models/User.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, patch, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';
import { uploadForPost } from './helpers/media.js';

useTestDatabase();
const app = createApp();

// Publishes a post with a picture
async function publish(author, communitySlug) {
  const file = await uploadForPost(app, author.cookie);
  const response = await post(app, '/posts', { text: 'Hi', media: [file], communitySlug }, { cookie: author.cookie });
  assert.equal(response.status, 201);
  return { id: response.body.id, mediaId: file.id, author, communitySlug };
}

// Checks every way to reach a post. They must all give the same answer.
async function checkVisibility(item, { cookie }, isVisible, note) {
  const single = await get(app, `/posts/${item.id}`, { cookie });
  assert.equal(single.status, isVisible ? 200 : 404, `${note}: the post itself`);

  const file = await get(app, `/media/${item.mediaId}`, { cookie });
  assert.equal(file.status, isVisible ? 200 : 404, `${note}: its picture`);

  // A list that refuses completely (404 for a blocked profile, 403 for a private
  // community) shows nothing, which is never too much
  const isIn = (list) => list.body.items?.some(({ id }) => id === item.id) ?? false;
  const profile = await get(app, `/users/${item.author.username}/posts`, { cookie });
  assert.equal(isIn(profile), isVisible && profile.status === 200, `${note}: on the profile`);
  if (item.communitySlug) {
    const community = await get(app, `/communities/${item.communitySlug}/posts`, { cookie });
    assert.equal(isIn(community), isVisible && community.status === 200, `${note}: in the community`);
  }
}

test('who sees a post, its picture and the lists it is in', async () => {
  const open = await createWithOwner();
  const closed = await createWithOwner({ visibility: 'private' });
  const author = await addMember(open.slug);
  const closedCommunity = await Community.findOne({ slug: closed.slug });
  await CommunityMember.create({ communityId: closedCommunity._id, userId: author.id, status: 'active' });

  const posts = {
    profile: await publish(author),
    open: await publish(author, open.slug),
    closed: await publish(author, closed.slug),
  };

  const blocked = await createAccount();
  await put(app, `/users/${blocked.username}/block`, { cookie: author.cookie });
  const blocker = await createAccount();
  await put(app, `/users/${author.username}/block`, { cookie: blocker.cookie });
  const blockedMember = await addMember(closed.slug);
  await put(app, `/users/${blockedMember.username}/block`, { cookie: author.cookie });
  // People can't hide from the moderators of a community by blocking them
  const blockedModerator = await addMember(closed.slug, { role: 'moderator' });
  await put(app, `/users/${blockedModerator.username}/block`, { cookie: author.cookie });

  const viewers = [
    ['visitor', {}, { profile: true, open: true, closed: false }],
    ['author', author, { profile: true, open: true, closed: true }],
    ['stranger', await createAccount(), { profile: true, open: true, closed: false }],
    ['member of the open one', await addMember(open.slug), { profile: true, open: true, closed: false }],
    ['member of the closed one', await addMember(closed.slug), { profile: true, open: true, closed: true }],
    ['waiting', await addMember(closed.slug, { status: 'pending' }), { profile: true, open: true, closed: false }],
    ['banned, open', await addMember(open.slug, { status: 'banned' }), { profile: true, open: false, closed: false }],
    ['banned, closed', await addMember(closed.slug, { status: 'banned' }), { profile: true, open: true, closed: false }],
    ['owner of the closed one', closed.owner, { profile: true, open: true, closed: true }],
    ['blocked by the author', blocked, { profile: false, open: false, closed: false }],
    ['has blocked the author', blocker, { profile: false, open: false, closed: false }],
    ['member, blocked by the author', blockedMember, { profile: false, open: false, closed: false }],
    ['moderator, blocked by the author', blockedModerator, { profile: false, open: false, closed: true }],
  ];
  for (const [name, viewer, expected] of viewers) {
    for (const [place, isVisible] of Object.entries(expected)) {
      await checkVisibility(posts[place], viewer, isVisible, `${name}, ${place}`);
    }
  }

  // After leaving the private community the others disappear, but not the own post
  const othersPost = await publish(closed.owner, closed.slug);
  await del(app, `${closed.path}/membership`, { cookie: author.cookie });
  await checkVisibility(posts.closed, author, true, 'author who has left');
  await checkVisibility(othersPost, author, false, 'post of someone else after leaving');

  // Suspending the author hides everything, also in the lists of others
  await User.updateOne({ _id: author.id }, { status: 'suspended' });
  for (const [place, item] of Object.entries(posts)) {
    await checkVisibility(item, closed.owner, false, `suspended author, ${place}`);
  }
  await checkVisibility(othersPost, closed.owner, true, 'post of someone else');
});

test('changing who can see a community changes its posts at once', async () => {
  const { slug, path, owner } = await createWithOwner();
  const item = await publish(owner, slug);
  const stranger = await createAccount();
  await checkVisibility(item, stranger, true, 'public');

  await patch(app, path, { visibility: 'private' }, { cookie: owner.cookie });
  await checkVisibility(item, stranger, false, 'now private');
  await checkVisibility(item, {}, false, 'now private, visitor');

  await patch(app, path, { visibility: 'public' }, { cookie: owner.cookie });
  await checkVisibility(item, stranger, true, 'public again');
});

test('a post that people may not see looks like one that does not exist', async () => {
  const { slug, owner } = await createWithOwner({ visibility: 'private' });
  const item = await publish(owner, slug);
  const { cookie } = await createAccount();

  const hidden = await get(app, `/posts/${item.id}`, { cookie });
  for (const id of ['000000000000000000000000', 'nothing', '%24ne']) {
    const missing = await get(app, `/posts/${id}`, { cookie });
    assert.equal(missing.status, 404);
    assert.deepEqual(missing.body, hidden.body);
  }
  // Also when trying to change it
  assert.equal((await patch(app, `/posts/${item.id}`, { text: 'x' }, { cookie })).status, 404);
  assert.equal((await del(app, `/posts/${item.id}`, { cookie })).status, 404);
});
