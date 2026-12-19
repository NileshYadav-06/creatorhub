import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { addSearchWords } from '../src/jobs/addSearchWords.js';
import { createPageQuery } from '../src/lib/page.js';
import { createSearchFilter, toSearchWords } from '../src/lib/searchWords.js';
import { Community } from '../src/models/Community.js';
import { Like } from '../src/models/Like.js';
import { Post } from '../src/models/Post.js';
import { User } from '../src/models/User.js';
import { createComment } from '../src/services/comment.service.js';
import { likePost } from '../src/services/interaction.service.js';
import { joinCommunity } from '../src/services/membership.service.js';
import { createPost } from '../src/services/post.service.js';
import { createVisibleFilter } from '../src/services/postVisibility.service.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, patch, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

function write(author, text, { slug, tags = [] } = {}) {
  return createPost(author.document, { text, tags, media: [], communitySlug: slug });
}

async function search(type, q, { cookie } = {}, extra = '') {
  const response = await get(app, `/search?type=${type}&q=${encodeURIComponent(q)}${extra}`, { cookie });
  assert.equal(response.status, 200, `${type}: ${q}`);
  return response.body.items;
}

async function searchPosts(q, viewer, extra) {
  return (await search('posts', q, viewer, extra)).map((item) => item.text);
}

test('text becomes simple words', () => {
  assert.deepEqual(toSearchWords('Café CAMERAS, café!', 'light_leaks'), ['cafe', 'cameras', 'light', 'leaks']);
  assert.deepEqual(toSearchWords('नमस्ते दुनिया'), ['नमस्ते', 'दुनिया']);
  assert.deepEqual(toSearchWords('', '!? ...'), []);
});

test('people are found by username and name, with the most followers first', async () => {
  const [anna, annabel, viewer] = [await createAccount(), await createAccount(), await createAccount()];
  await patch(app, '/users/me', { displayName: 'Ännchen Köhler' }, { cookie: anna.cookie });
  await patch(app, '/users/me', { displayName: 'Annchen Smith' }, { cookie: annabel.cookie });
  await put(app, `/users/${annabel.username}/follow`, { cookie: viewer.cookie });

  const found = await search('users', 'annch', viewer);
  assert.deepEqual(found.map((item) => item.username), [annabel.username, anna.username]);
  assert.equal(found[0].isFollowing, true);
  assert.equal(found[0].email, undefined);
  assert.equal(found[0].searchWords, undefined);

  assert.equal((await search('users', 'köhler ann')).length, 1);
  assert.equal((await search('users', `@${anna.username}`))[0].username, anna.username);
  assert.equal((await search('users', 'ohler')).length, 0); // only beginnings of words
});

test('posts are found by words and tags, also after editing', async () => {
  const author = await createAccount();
  const { id } = await write(author, 'Old zebra pictures', { tags: ['safari_trip'] });
  await write(author, 'नमस्ते ज़ेबरा');

  for (const q of ['zebra', 'ZEB', 'pictures zebra', '#safari_trip']) {
    assert.deepEqual(await searchPosts(q), ['Old zebra pictures'], q);
  }
  assert.deepEqual(await searchPosts('नमस्ते'), ['नमस्ते ज़ेबरा']);
  assert.deepEqual(await searchPosts('zebra elephant'), []);

  await patch(app, `/posts/${id}`, { text: 'New lion pictures' }, { cookie: author.cookie });
  assert.deepEqual(await searchPosts('zebra'), []);
  assert.deepEqual(await searchPosts('lion'), ['New lion pictures']);
  await del(app, `/posts/${id}`, { cookie: author.cookie });
  assert.deepEqual(await searchPosts('lion'), []);
});

test('the search never shows private, blocked, suspended or archived content', async () => {
  const closed = await createWithOwner({ visibility: 'private' });
  const archived = await createWithOwner({ name: 'Walrus archive' });
  const author = await addMember(closed.slug);
  await joinCommunity(archived.slug, author.document);
  await patch(app, '/users/me', { displayName: 'Walrus Fan' }, { cookie: author.cookie });
  await write(author, 'walrus public');
  await write(author, 'walrus private', { slug: closed.slug });
  await write(author, 'walrus archived', { slug: archived.slug });
  await post(app, `${archived.path}/archive`, undefined, { cookie: archived.owner.cookie });

  assert.deepEqual(await searchPosts('walrus'), ['walrus public']);
  assert.deepEqual((await searchPosts('walrus', closed.owner)).sort(), ['walrus private', 'walrus public']);
  assert.deepEqual(await search('communities', 'walrus'), []);

  const blocked = await createAccount();
  await put(app, `/users/${blocked.username}/block`, { cookie: author.cookie });
  assert.deepEqual(await searchPosts('walrus', blocked), []);
  assert.deepEqual(await search('users', 'walrus', blocked), []);
  const suggestions = await get(app, '/search/suggestions?q=walrus', { cookie: blocked.cookie });
  assert.deepEqual(suggestions.body, { users: [], communities: [] });

  await User.updateOne({ _id: author.id }, { status: 'suspended' });
  assert.deepEqual(await searchPosts('walrus'), []);
  assert.deepEqual(await search('users', 'walrus'), []);
});

test('suggestions show a few people and communities', async () => {
  const { slug, owner } = await createWithOwner({ name: 'Penguin club' });
  await patch(app, '/users/me', { displayName: 'Penguin Pete' }, { cookie: owner.cookie });

  const { body } = await get(app, '/search/suggestions?q=peng');
  assert.deepEqual(body.users.map((item) => item.username), [owner.username]);
  assert.deepEqual(body.communities.map((item) => item.slug), [slug]);
});

test('results have pages, and wrong searches are refused', async () => {
  const author = await createAccount();
  for (let i = 1; i <= 5; i += 1) {
    await write(author, `giraffe ${i}`);
  }
  const path = '/search?type=posts&sort=latest&q=giraffe&limit=3';
  const first = await get(app, path);
  const second = await get(app, `${path}&cursor=${first.body.nextCursor}`);
  const texts = [...first.body.items, ...second.body.items].map((item) => item.text);
  assert.deepEqual(texts, ['giraffe 5', 'giraffe 4', 'giraffe 3', 'giraffe 2', 'giraffe 1']);

  for (const query of ['type=posts', 'type=posts&q=a', 'type=cats&q=giraffe', 'type=posts&q[$ne]=x', `type=posts&q=${'x'.repeat(81)}`]) {
    assert.equal((await get(app, `/search?${query}`)).status, 400, query);
  }
  for (const q of ['!?', '.*', '$$', '((']) {
    assert.deepEqual(await searchPosts(q), [], q);
  }
});

test('records from before the search get their words', async () => {
  const { slug, owner } = await createWithOwner({ name: 'Flamingo lake' });
  await write(owner, 'flamingo post');
  for (const Model of [User, Community, Post]) {
    await Model.collection.updateMany({}, { $unset: { searchWords: '' } });
  }
  assert.deepEqual(await searchPosts('flamingo'), []);

  await addSearchWords();
  assert.deepEqual(await searchPosts('flamingo'), ['flamingo post']);
  assert.deepEqual((await search('communities', 'flamingo')).map((item) => item.slug), [slug]);
  assert.equal((await search('users', owner.username)).length, 1);
});

test('searching a very common word does not read all posts', async () => {
  const author = await createAccount();
  await Post.insertMany(
    Array.from({ length: 3000 }, (_, i) => ({
      authorId: author.id,
      type: 'text',
      text: 'common',
      searchWords: ['common'],
      visibility: 'public',
      hotScore: 1000 + i,
    })),
  );
  for (const sortBy of [undefined, 'hotScore']) {
    const filter = await createVisibleFilter(createSearchFilter('common'), null);
    const plan = await createPageQuery(Post, filter, { limit: 20, sortBy }).explain('executionStats');
    assert.ok(plan.executionStats.totalDocsExamined < 300, `read ${plan.executionStats.totalDocsExamined} posts`);
  }
});

test('trending posts are ordered by recent likes and comments', async () => {
  const closed = await createWithOwner({ visibility: 'private' });
  const author = closed.owner;
  const people = [await createAccount(), await createAccount(), await createAccount()];
  const liked = await write(author, 'trend liked');
  const discussed = await write(author, 'trend discussed');
  const oldLikes = await write(author, 'trend old');
  const hidden = await write(author, 'trend private', { slug: closed.slug });
  await write(author, 'trend ignored');

  for (const person of people) {
    await likePost(liked.id, person.document);
    await createComment(discussed.id, person.document, { text: 'Hi' });
  }
  await createComment(hidden.id, author.document, { text: 'Hi' });

  // Likes from three days ago count for the week, but not for the day
  const threeDaysAgo = Math.floor(Date.now() / 1000) - 3 * 24 * 60 * 60;
  for (let i = 0; i < 4; i += 1) {
    const _id = mongoose.mongo.ObjectId.createFromTime(threeDaysAgo + i);
    await Like.create({ _id, userId: new mongoose.Types.ObjectId(), postId: oldLikes.id });
  }

  const getTrending = async (window, cookie) => {
    const { body } = await get(app, `/trending?type=posts&window=${window}`, { cookie });
    return body.items.map((item) => item.text).filter((text) => text.startsWith('trend'));
  };
  assert.deepEqual(await getTrending('day'), ['trend discussed', 'trend liked']);
  assert.deepEqual(await getTrending('week'), ['trend discussed', 'trend old', 'trend liked']);
  assert.deepEqual(await getTrending('day', author.cookie), ['trend discussed', 'trend liked']);

  await put(app, `/users/${people[0].username}/block`, { cookie: author.cookie });
  assert.deepEqual(await getTrending('week', people[0].cookie), []);
  assert.equal((await get(app, '/trending?window=year')).status, 400);
});

test('trending communities are the public ones with the most new members', async () => {
  const [small, big, closed, archived] = [
    await createWithOwner(),
    await createWithOwner(),
    await createWithOwner({ visibility: 'private' }),
    await createWithOwner(),
  ];
  for (const [community, count] of [[small, 1], [big, 2], [closed, 3], [archived, 3]]) {
    for (let i = 0; i < count; i += 1) {
      await addMember(community.slug);
    }
  }
  await post(app, `${archived.path}/archive`, undefined, { cookie: archived.owner.cookie });

  const { body } = await get(app, '/trending?type=communities');
  const slugs = body.items.map((item) => item.slug);
  assert.ok(slugs.includes(small.slug) && slugs.indexOf(big.slug) < slugs.indexOf(small.slug));
  assert.ok(!slugs.includes(closed.slug) && !slugs.includes(archived.slug));
});
