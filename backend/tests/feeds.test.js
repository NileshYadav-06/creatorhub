import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createPageQuery } from '../src/lib/page.js';
import { Community } from '../src/models/Community.js';
import { CommunityMember } from '../src/models/CommunityMember.js';
import { Follow } from '../src/models/Follow.js';
import { Post } from '../src/models/Post.js';
import { User } from '../src/models/User.js';
import { feedFilters } from '../src/services/feed.service.js';
import { createPost } from '../src/services/post.service.js';
import { createVisibleFilter } from '../src/services/postVisibility.service.js';
import { follow } from '../src/services/social.service.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

function write(author, text, communitySlug) {
  return createPost(author.document, { text, tags: [], media: [], communitySlug });
}

async function join(account, slug, status = 'active') {
  const community = await Community.findOne({ slug });
  await CommunityMember.create({ communityId: community._id, userId: account.id, status });
}

// Only the posts of this test, because all tests share one database
async function getTexts(path, { cookie } = {}, prefix = '') {
  const response = await get(app, path, { cookie });
  assert.equal(response.status, 200, path);
  return response.body.items.map((item) => item.text).filter((text) => text.startsWith(prefix));
}

test('each feed has exactly the posts that belong in it', async () => {
  const viewer = await createAccount();
  const followed = await createAccount();
  const stranger = await createAccount();
  await follow(viewer.document, followed.username);
  const joined = await createWithOwner();
  await join(viewer, joined.slug);
  const other = await createWithOwner();
  await join(followed, other.slug);

  await write(viewer, 'A own');
  await write(followed, 'A followed');
  await write(followed, 'A followed, other community', other.slug);
  await write(joined.owner, 'A joined community', joined.slug);
  await write(stranger, 'A stranger');
  await write(other.owner, 'A other community', other.slug);

  const inHome = ['A joined community', 'A followed, other community', 'A followed', 'A own'];
  assert.deepEqual(await getTexts('/posts/feed/home', viewer), inHome);
  assert.deepEqual(await getTexts('/posts/feed/following', viewer), ['A followed, other community', 'A followed']);
  const explore = await getTexts('/posts/feed/explore?sort=latest', {}, 'A ');
  assert.deepEqual(explore, ['A other community', 'A stranger', ...inHome]);

  // After unfollowing and leaving, only the own post stays
  await del(app, `/users/${followed.username}/follow`, { cookie: viewer.cookie });
  await del(app, `${joined.path}/membership`, { cookie: viewer.cookie });
  assert.deepEqual(await getTexts('/posts/feed/home', viewer), ['A own']);
  assert.deepEqual(await getTexts('/posts/feed/following', viewer), []);
});

test('no feed shows a post that the viewer may not see', async () => {
  const viewer = await createAccount();
  const author = await createAccount();
  await follow(viewer.document, author.username);

  const closed = await createWithOwner({ visibility: 'private' });
  await join(author, closed.slug);
  const own = await createWithOwner({ visibility: 'private' });
  await join(author, own.slug);
  await join(viewer, own.slug);
  const banning = await createWithOwner();
  await join(author, banning.slug);
  await join(viewer, banning.slug, 'banned');
  const archived = await createWithOwner();
  await join(author, archived.slug);

  await write(author, 'B fine');
  await write(author, 'B private, not a member', closed.slug);
  await write(author, 'B private, member', own.slug);
  await write(author, 'B banned', banning.slug);
  await write(author, 'B archived', archived.slug);
  const { id: deletedId } = await write(author, 'B deleted');
  await del(app, `/posts/${deletedId}`, { cookie: author.cookie });
  await post(app, `${archived.path}/archive`, undefined, { cookie: archived.owner.cookie });

  for (const sort of ['latest', 'popular']) {
    const home = await getTexts(`/posts/feed/home?sort=${sort}`, viewer);
    assert.deepEqual(home.sort(), ['B archived', 'B fine', 'B private, member'], `home, ${sort}`);
    const following = await getTexts(`/posts/feed/following?sort=${sort}`, viewer);
    assert.deepEqual(following.sort(), ['B archived', 'B fine', 'B private, member'], `following, ${sort}`);
    // Only public posts, and an archived community can't be discovered
    assert.deepEqual(await getTexts(`/posts/feed/explore?sort=${sort}`, viewer, 'B '), ['B fine'], `explore, ${sort}`);
    const visitor = await getTexts(`/posts/feed/explore?sort=${sort}`, {}, 'B ');
    assert.deepEqual(visitor.sort(), ['B banned', 'B fine'], `explore as a visitor, ${sort}`);
  }

  await User.updateOne({ _id: author.id }, { status: 'suspended' });
  assert.deepEqual(await getTexts('/posts/feed/home', viewer), []);
  assert.deepEqual(await getTexts('/posts/feed/explore', {}, 'B '), []);
  await User.updateOne({ _id: author.id }, { status: 'active' });

  await put(app, `/users/${viewer.username}/block`, { cookie: author.cookie });
  for (const feed of ['home', 'following', 'explore']) {
    assert.deepEqual(await getTexts(`/posts/feed/${feed}`, viewer, 'B '), [], `${feed}, after a block`);
  }
});

test('popular sorts by the score, and latest by time', async () => {
  const { slug, path, owner } = await createWithOwner();
  const ids = {};
  for (const name of ['old', 'liked', 'discussed', 'new']) {
    ids[name] = (await write(owner, name, slug)).id;
  }
  const people = [await addMember(slug), await addMember(slug), await addMember(slug)];
  for (const { cookie } of people) {
    await put(app, `/posts/${ids.liked}/likes`, { cookie });
    await post(app, `/posts/${ids.discussed}/comments`, { text: 'Hi' }, { cookie });
  }

  assert.deepEqual(await getTexts(`${path}/posts`), ['new', 'discussed', 'liked', 'old']);
  assert.deepEqual(await getTexts(`${path}/posts?sort=popular`), ['discussed', 'liked', 'new', 'old']);

  // Ten times the engagement is worth 12.5 hours: 3 likes lose against a day
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const saved = await Post.findById(ids.liked);
  const score = saved.hotScore - 86_400 / 45_000;
  await Post.collection.updateOne({ _id: saved._id }, { $set: { createdAt: yesterday, hotScore: score } });
  assert.deepEqual(await getTexts(`${path}/posts?sort=popular`), ['discussed', 'new', 'old', 'liked']);
});

test('pages have no duplicates and no gaps, also when posts arrive in between', async () => {
  const viewer = await createAccount();
  for (let i = 0; i < 7; i += 1) {
    await write(viewer, `Post ${i}`);
  }
  // The same score for all, so that only the id decides
  await Post.updateMany({ authorId: viewer.id }, { hotScore: 12345.678901234567 });

  for (const sort of ['latest', 'popular']) {
    const expected = await getTexts(`/posts/feed/home?sort=${sort}`, viewer);
    const seen = [];
    let cursor = '';
    do {
      const response = await get(app, `/posts/feed/home?sort=${sort}&limit=3${cursor}`, { cookie: viewer.cookie });
      seen.push(...response.body.items.map((item) => item.text));
      cursor = response.body.nextCursor && `&cursor=${response.body.nextCursor}`;
      await write(viewer, `Arrived during ${sort}`); // has a much higher score
    } while (cursor);
    assert.deepEqual(seen, expected, sort);
  }
});

test('home and following need a login, and wrong addresses are refused', async () => {
  assert.equal((await get(app, '/posts/feed/home')).status, 401);
  assert.equal((await get(app, '/posts/feed/following')).status, 401);
  assert.equal((await get(app, '/posts/feed/explore')).status, 200);
  const { cookie } = await createAccount();
  for (const query of ['sort=random', 'limit=51', 'cursor=x', 'sort=popular&cursor=000000000000000000000000']) {
    assert.equal((await get(app, `/posts/feed/home?${query}`, { cookie })).status, 400, query);
  }
});

// A small version of the measurement that found a missing index in Phase 6
test('no feed has to read all posts, also for someone who follows very many people', async () => {
  const id = () => new mongoose.Types.ObjectId();
  const people = Array.from({ length: 300 }, (_, i) => ({
    _id: id(),
    email: `crowd${i}@example.com`,
    username: `crowd${i}`,
    displayName: `Crowd ${i}`,
    passwordHash: 'x',
  }));
  await User.insertMany(people);
  const start = Date.now() - 3000 * 60_000;
  await Post.insertMany(
    Array.from({ length: 3000 }, (_, i) => ({
      authorId: people[(i * 31) % 300]._id,
      type: 'text',
      text: 'Crowd',
      visibility: 'public',
      createdAt: new Date(start + i * 60_000),
      hotScore: (start + i * 60_000) / 45e6 + ((i * 13) % 20) / 10,
    })),
  );
  const { document: viewer } = await createAccount();
  await Follow.insertMany(people.slice(0, 250).map((person) => ({ followerId: viewer._id, followingId: person._id })));

  for (const feed of ['home', 'following', 'explore']) {
    for (const sortBy of [undefined, 'hotScore']) {
      const filter = await createVisibleFilter(await feedFilters[feed](viewer), viewer);
      const plan = await createPageQuery(Post, filter, { limit: 20, sortBy }).explain('executionStats');
      const { totalDocsExamined } = plan.executionStats;
      const note = `${feed}, ${sortBy ?? 'latest'}: read ${totalDocsExamined} posts`;
      assert.ok(totalDocsExamined < 300, note);
      assert.ok(!JSON.stringify(plan.queryPlanner.winningPlan).includes('COLLSCAN'), note);
    }
  }
});
