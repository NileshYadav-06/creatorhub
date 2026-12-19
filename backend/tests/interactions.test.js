import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { addMissingScores } from '../src/lib/hotScore.js';
import { Bookmark } from '../src/models/Bookmark.js';
import { Like } from '../src/models/Like.js';
import { Post } from '../src/models/Post.js';
import { likePost } from '../src/services/interaction.service.js';
import { createPost, deletePost } from '../src/services/post.service.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

function write(author, communitySlug) {
  return createPost(author.document, { text: 'Hello', tags: [], media: [], communitySlug });
}

// The formula from ARCHITECTURE.md §8, written a second time on purpose
async function checkScore(id) {
  const saved = await Post.findById(id);
  const engagement = Math.max(1, saved.likeCount + 2 * saved.commentCount);
  const expected = Math.log10(engagement) + saved.createdAt.getTime() / 1000 / 45_000;
  assert.ok(Math.abs(saved.hotScore - expected) < 1e-9, `${saved.hotScore} should be ${expected}`);
  return saved;
}

function getIds(response) {
  return response.body.items.map((item) => item.id);
}

test('like and unlike change the number, and repeating changes nothing', async () => {
  const author = await createAccount();
  const fan = await createAccount();
  const { id } = await write(author);

  for (let i = 0; i < 2; i += 1) {
    const response = await put(app, `/posts/${id}/likes`, { cookie: fan.cookie });
    assert.deepEqual(response.body, { isLiked: true, likeCount: 1 });
  }
  // It is still there after loading the page again, for this person only
  assert.equal((await get(app, `/posts/${id}`, { cookie: fan.cookie })).body.isLiked, true);
  const seenByAuthor = (await get(app, `/posts/${id}`, { cookie: author.cookie })).body;
  assert.equal(seenByAuthor.isLiked, false);
  assert.equal(seenByAuthor.likeCount, 1);

  for (let i = 0; i < 2; i += 1) {
    const response = await del(app, `/posts/${id}/likes`, { cookie: fan.cookie });
    assert.deepEqual(response.body, { isLiked: false, likeCount: 0 });
  }
  await checkScore(id);
  assert.equal((await put(app, `/posts/${id}/likes`)).status, 401);
});

test('20 clicks of one person count once, and 15 people at once count 15 times', async () => {
  const author = await createAccount();
  const { id } = await write(author);
  await Promise.all(Array.from({ length: 20 }, () => put(app, `/posts/${id}/likes`, { cookie: author.cookie })));
  assert.equal((await checkScore(id)).likeCount, 1);

  const people = await Promise.all(Array.from({ length: 15 }, createAccount));
  await Promise.all(people.map((person) => likePost(id, person.document)));
  assert.equal((await checkScore(id)).likeCount, 16);
  assert.equal(await Like.countDocuments({ postId: id }), 16);
});

test('who may like and comment, and who may not', async () => {
  const open = await createWithOwner();
  const closed = await createWithOwner({ visibility: 'private' });
  const inOpen = await write(open.owner, open.slug);
  const author = await addMember(closed.slug);
  const inClosed = await write(author, closed.slug);
  const onProfile = await write(author);

  const blocked = await createAccount();
  await put(app, `/users/${blocked.username}/block`, { cookie: author.cookie });
  const blockedModerator = await addMember(closed.slug, { role: 'moderator' });
  await put(app, `/users/${blockedModerator.username}/block`, { cookie: author.cookie });

  const check = async (item, { cookie }, likeStatus, commentStatus, note) => {
    assert.equal((await put(app, `/posts/${item.id}/likes`, { cookie })).status, likeStatus, `${note}: like`);
    const comment = await post(app, `/posts/${item.id}/comments`, { text: 'Hi' }, { cookie });
    assert.equal(comment.status, commentStatus, `${note}: comment`);
  };

  const stranger = await createAccount();
  await check(inOpen, stranger, 200, 201, 'not a member, public community');
  await check(inOpen, {}, 401, 401, 'visitor');
  await check(inOpen, await addMember(open.slug, { status: 'banned' }), 404, 404, 'banned');
  await check(inClosed, await addMember(closed.slug), 200, 201, 'member, private community');
  await check(inClosed, stranger, 404, 404, 'not a member, private community');
  await check(inClosed, await addMember(closed.slug, { status: 'pending' }), 404, 404, 'waiting');
  await check(onProfile, stranger, 200, 201, 'post on a profile');
  await check(onProfile, blocked, 404, 404, 'blocked');
  // They see the post to moderate it, but a block still means no contact
  await check(inClosed, blockedModerator, 403, 403, 'moderator, blocked by the author');

  // The author sees the own post after leaving, but is no longer part of the talk
  assert.equal((await get(app, `/posts/${inClosed.id}`, { cookie: author.cookie })).body.canInteract, true);
  await del(app, `${closed.path}/membership`, { cookie: author.cookie });
  assert.equal((await get(app, `/posts/${inClosed.id}`, { cookie: author.cookie })).body.canInteract, false);
  await check(inClosed, author, 403, 403, 'author who has left');

  // An archived community is read-only, but a like can always be taken back
  await post(app, `${open.path}/archive`, undefined, { cookie: open.owner.cookie });
  assert.equal((await get(app, `/posts/${inOpen.id}`, { cookie: stranger.cookie })).body.canInteract, false);
  await check(inOpen, open.owner, 409, 409, 'archived');
  assert.equal((await del(app, `/posts/${inOpen.id}/likes`, { cookie: stranger.cookie })).body.likeCount, 0);
});

test('saved posts are private, in order, and repeating changes nothing', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  const [first, second] = [await write(author), await write(author)];

  // Saved in the other order than they were published
  for (const item of [second, second, first]) {
    const response = await put(app, `/bookmarks/${item.id}`, { cookie: reader.cookie });
    assert.deepEqual(response.body, { isBookmarked: true });
  }
  const list = await get(app, '/bookmarks', { cookie: reader.cookie });
  assert.deepEqual(getIds(list), [first.id, second.id]);
  assert.ok(list.body.items.every((item) => item.isBookmarked));

  // Nobody else sees it, not even the author of the post
  assert.deepEqual(getIds(await get(app, '/bookmarks', { cookie: author.cookie })), []);
  const seenByAuthor = await get(app, `/posts/${first.id}`, { cookie: author.cookie });
  assert.equal(seenByAuthor.body.isBookmarked, false);
  assert.ok(!('bookmarkCount' in seenByAuthor.body));
  assert.equal((await get(app, '/bookmarks')).status, 401);

  const page = await get(app, '/bookmarks?limit=1', { cookie: reader.cookie });
  const next = await get(app, `/bookmarks?limit=1&cursor=${page.body.nextCursor}`, { cookie: reader.cookie });
  assert.deepEqual([page, next].flatMap(getIds), [first.id, second.id]);

  assert.deepEqual((await del(app, `/bookmarks/${first.id}`, { cookie: reader.cookie })).body, { isBookmarked: false });
  assert.deepEqual(getIds(await get(app, '/bookmarks', { cookie: reader.cookie })), [second.id]);
});

test('saved posts disappear when people may no longer see them, and can still be removed', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  const reader = await addMember(slug);
  const item = await write(owner, slug);
  await put(app, `/bookmarks/${item.id}`, { cookie: reader.cookie });
  await del(app, `${path}/membership`, { cookie: reader.cookie });

  assert.deepEqual(getIds(await get(app, '/bookmarks', { cookie: reader.cookie })), []);
  assert.equal((await put(app, `/bookmarks/${item.id}`, { cookie: reader.cookie })).status, 404);
  assert.equal((await del(app, `/bookmarks/${item.id}`, { cookie: reader.cookie })).status, 200);
  assert.equal(await Bookmark.countDocuments({ postId: item.id }), 0);

  // Removing says the same for a post that never existed
  assert.deepEqual((await del(app, '/bookmarks/000000000000000000000000', { cookie: reader.cookie })).body, {
    isBookmarked: false,
  });
  assert.equal((await put(app, '/bookmarks/nothing', { cookie: reader.cookie })).status, 404);
});

test('deleting a post deletes its likes and saved places', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  const { id } = await write(author);
  await put(app, `/posts/${id}/likes`, { cookie: reader.cookie });
  await put(app, `/bookmarks/${id}`, { cookie: reader.cookie });

  await del(app, `/posts/${id}`, { cookie: author.cookie });
  assert.equal(await Like.countDocuments({ postId: id }), 0);
  assert.equal(await Bookmark.countDocuments({ postId: id }), 0);
  assert.deepEqual(getIds(await get(app, '/bookmarks', { cookie: reader.cookie })), []);
  assert.equal((await put(app, `/posts/${id}/likes`, { cookie: reader.cookie })).status, 404);
});

test('liking while the post is being deleted never leaves a like behind', async () => {
  const author = await createAccount();
  const fans = await Promise.all(Array.from({ length: 4 }, createAccount));
  for (let i = 0; i < 10; i += 1) {
    const { id } = await write(author);
    await Promise.allSettled([
      ...fans.map((fan) => likePost(id, fan.document)),
      deletePost(id, author.document),
    ]);
    assert.equal((await Post.findById(id)).status, 'deleted');
    assert.equal(await Like.countDocuments({ postId: id }), 0);
  }
});

test('posts from before Phase 6 get their numbers and score', async () => {
  const author = await createAccount();
  const { id } = await write(author);
  // Without Mongoose, which would add the default values
  await Post.collection.updateOne(
    { _id: (await Post.findById(id))._id },
    { $unset: { likeCount: '', commentCount: '', hotScore: '' } },
  );
  assert.equal((await get(app, `/posts/${id}`)).body.likeCount, 0);

  await addMissingScores();
  const saved = await checkScore(id);
  assert.equal(saved.likeCount, 0);
  await put(app, `/posts/${id}/likes`, { cookie: author.cookie });
  assert.equal((await checkScore(id)).likeCount, 1);
});
