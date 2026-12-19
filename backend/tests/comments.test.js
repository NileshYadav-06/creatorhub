import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { Comment } from '../src/models/Comment.js';
import { Post } from '../src/models/Post.js';
import { User } from '../src/models/User.js';
import { createComment, deleteComment } from '../src/services/comment.service.js';
import { createPost } from '../src/services/post.service.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, patch, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

function write(author, communitySlug) {
  return createPost(author.document, { text: 'Hello', tags: [], media: [], communitySlug });
}

// Without the limit of the API
function answer(postId, author, text = 'Hi', parentId = null) {
  return createComment(postId, author.document, { text, parentId });
}

function getTexts(response) {
  return response.body.items.map((item) => (item.isGone ? '(gone)' : item.text));
}

async function getCommentCount(postId) {
  return (await Post.findById(postId)).commentCount;
}

test('comments are newest first, replies oldest first, and all are counted', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  const { id } = await write(author);
  const path = `/posts/${id}/comments`;

  const first = await post(app, path, { text: ' First\r\n\r\n\r\n\r\nline ' }, { cookie: reader.cookie });
  assert.equal(first.status, 201);
  assert.equal(first.body.text, 'First\n\nline');
  assert.equal(first.body.isOwn, true);
  await post(app, path, { text: 'Second' }, { cookie: author.cookie });
  for (const text of ['Reply 1', 'Reply 2', 'Reply 3']) {
    const reply = await post(app, path, { text, parentId: first.body.id }, { cookie: author.cookie });
    assert.equal(reply.body.parentId, first.body.id);
  }

  const list = await get(app, path);
  assert.deepEqual(getTexts(list), ['Second', 'First\n\nline']);
  assert.equal(list.body.items[1].replyCount, 3);
  assert.equal(list.body.items[1].isOwn, false);
  assert.ok(!list.text.includes('@example.com'));

  const replies = `${path}?parentId=${first.body.id}&limit=2`;
  const page = await get(app, replies);
  const next = await get(app, `${replies}&cursor=${page.body.nextCursor}`);
  assert.deepEqual([page, next].flatMap(getTexts), ['Reply 1', 'Reply 2', 'Reply 3']);
  assert.equal(next.body.nextCursor, null);

  assert.equal((await get(app, `/posts/${id}`)).body.commentCount, 5);
});

test('wrong comments are refused', async () => {
  const author = await createAccount();
  const { id } = await write(author);
  const other = await write(author);
  const path = `/posts/${id}/comments`;
  const comment = await answer(id, author);
  const reply = await answer(id, author, 'Reply', comment.id);

  for (const text of ['', ' \n ', 'x'.repeat(2001), null, { $ne: null }]) {
    assert.equal((await post(app, path, { text }, { cookie: author.cookie })).status, 400);
  }
  const cases = {
    'a reply to a reply': [path, reply.id, 404],
    'a comment of another post': [`/posts/${other.id}/comments`, comment.id, 404],
    'a comment that never existed': [path, '000000000000000000000000', 404],
    'not an id': [path, 'nothing', 400],
  };
  for (const [name, [target, parentId, status]] of Object.entries(cases)) {
    assert.equal((await post(app, target, { text: 'Hi', parentId }, { cookie: author.cookie })).status, status, name);
  }
  assert.equal((await get(app, `${path}?parentId=x`)).status, 400);
  assert.equal(await getCommentCount(id), 2);
  assert.equal(await getCommentCount(other.id), 0);
});

test('people edit and delete only their own comments', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  const { id } = await write(author);
  const { id: commentId } = await answer(id, reader);
  const path = `/comments/${commentId}`;

  const edited = await patch(app, path, { text: 'Better' }, { cookie: reader.cookie });
  assert.equal(edited.body.text, 'Better');
  assert.ok(edited.body.editedAt);
  assert.equal((await patch(app, path, { text: ' ' }, { cookie: reader.cookie })).status, 400);

  // Not even the author of the post
  assert.equal((await patch(app, path, { text: 'Stolen' }, { cookie: author.cookie })).status, 403);
  assert.equal((await del(app, path, { cookie: author.cookie })).status, 403);
  assert.equal((await patch(app, path, { text: 'Stolen' })).status, 401);
  assert.equal((await del(app, path)).status, 401);
  assert.equal((await del(app, '/comments/nothing', { cookie: reader.cookie })).status, 404);

  const remove = () => del(app, path, { cookie: reader.cookie });
  const statuses = (await Promise.all([remove(), remove()])).map((response) => response.status).sort();
  assert.deepEqual(statuses, [204, 404]);
  assert.equal(await getCommentCount(id), 0);
  assert.equal(await Comment.countDocuments({ postId: id }), 0);
});

test('a deleted comment keeps its place until the last reply is gone', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  const { id } = await write(author);
  const comment = await answer(id, reader, 'A secret');
  const reply = await answer(id, author, 'An answer', comment.id);

  await del(app, `/comments/${comment.id}`, { cookie: reader.cookie });
  const list = await get(app, `/posts/${id}/comments`);
  assert.equal(list.body.items[0].isGone, true);
  assert.equal(list.body.items[0].replyCount, 1);
  assert.equal(list.body.items[0].author, undefined);
  assert.ok(!list.text.includes('secret') && !list.text.includes(reader.username));
  assert.deepEqual(getTexts(await get(app, `/posts/${id}/comments?parentId=${comment.id}`)), ['An answer']);
  assert.equal(await getCommentCount(id), 1);

  // Nobody can answer or change it any more
  const late = await post(app, `/posts/${id}/comments`, { text: 'Hi', parentId: comment.id }, { cookie: author.cookie });
  assert.equal(late.status, 404);
  assert.equal((await patch(app, `/comments/${comment.id}`, { text: 'Back' }, { cookie: reader.cookie })).status, 404);

  await del(app, `/comments/${reply.id}`, { cookie: author.cookie });
  assert.equal(await Comment.countDocuments({ postId: id }), 0);
  assert.equal(await getCommentCount(id), 0);
});

test('comments in a private community are only for members, also for the author who left', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  const author = await addMember(slug);
  const { id } = await write(author, slug);
  const comment = await answer(id, owner, 'Only for members');
  const own = await answer(id, author, 'Mine');
  const stranger = await createAccount();
  const comments = `/posts/${id}/comments`;

  for (const cookie of [undefined, stranger.cookie]) {
    const refused = await get(app, comments, { cookie });
    assert.equal(refused.status, 404);
    assert.ok(!refused.text.includes('Only for members'));
  }
  assert.equal((await del(app, `/comments/${comment.id}`, { cookie: stranger.cookie })).status, 404);

  await del(app, `${path}/membership`, { cookie: author.cookie });
  assert.equal((await get(app, `/posts/${id}`, { cookie: author.cookie })).status, 200);
  const afterLeaving = await get(app, comments, { cookie: author.cookie });
  assert.equal(afterLeaving.status, 403);
  assert.ok(!afterLeaving.text.includes('Only for members'));

  // The own comment can still be deleted, but not edited
  assert.equal((await patch(app, `/comments/${own.id}`, { text: 'New' }, { cookie: author.cookie })).status, 403);
  assert.equal((await del(app, `/comments/${own.id}`, { cookie: author.cookie })).status, 204);
  assert.deepEqual(getTexts(await get(app, comments, { cookie: owner.cookie })), ['Only for members']);
});

test('people who blocked each other do not see or answer each other, but moderators see all', async () => {
  const { slug, owner } = await createWithOwner();
  const maya = await addMember(slug);
  const sam = await addMember(slug);
  const { id } = await write(owner, slug);
  const fromMaya = await answer(id, maya, 'From Maya');
  await answer(id, sam, 'From Sam');
  await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie });
  await put(app, `/users/${sam.username}/block`, { cookie: owner.cookie });

  const seenBy = async ({ cookie }) => getTexts(await get(app, `/posts/${id}/comments`, { cookie }));
  assert.deepEqual(await seenBy(maya), ['From Maya']);
  assert.deepEqual(await seenBy({}), ['From Sam', 'From Maya']);
  assert.deepEqual(await seenBy(owner), ['From Sam', 'From Maya']);

  // Sam was blocked by the author of this post, so use one by somebody else
  const other = await write(await addMember(slug), slug);
  const comment = await answer(other.id, maya, 'From Maya');
  const reply = { text: 'Hi', parentId: comment.id };
  assert.equal((await post(app, `/posts/${other.id}/comments`, reply, { cookie: sam.cookie })).status, 404);
  assert.equal((await Comment.findById(comment.id)).replyCount, 0);
  assert.ok(fromMaya.id);
});

test('comments of suspended people disappear, but not the replies of others', async () => {
  const author = await createAccount();
  const troll = await createAccount();
  const { id } = await write(author);
  const withReply = await answer(id, troll, 'Rude 1');
  await answer(id, author, 'Please stop', withReply.id);
  await answer(id, troll, 'Rude 2');
  await User.updateOne({ _id: troll.id }, { status: 'suspended' });

  const list = await get(app, `/posts/${id}/comments`);
  assert.deepEqual(getTexts(list), ['(gone)']);
  assert.ok(!list.text.includes('Rude') && !list.text.includes(troll.username));
  assert.deepEqual(getTexts(await get(app, `/posts/${id}/comments?parentId=${withReply.id}`)), ['Please stop']);
});

test('many comments at the same moment are all counted', async () => {
  const author = await createAccount();
  const { id } = await write(author);
  await Promise.all(Array.from({ length: 15 }, (_, i) => answer(id, author, `Comment ${i}`)));
  assert.equal(await getCommentCount(id), 15);
  assert.equal(await Comment.countDocuments({ postId: id }), 15);
});

test('answering a comment while it is being deleted keeps everything consistent', async () => {
  const author = await createAccount();
  const reader = await createAccount();
  for (let i = 0; i < 12; i += 1) {
    const { id } = await write(author);
    const comment = await answer(id, reader);
    await Promise.allSettled([
      answer(id, author, 'Reply', comment.id),
      deleteComment(comment.id, reader.document),
    ]);

    const replies = await Comment.countDocuments({ postId: id, parentId: comment.id });
    const parent = await Comment.findById(comment.id);
    // Either the reply came first and the place stays, or both are gone
    assert.equal(parent?.replyCount ?? 0, replies);
    assert.equal(parent?.status ?? 'deleted', 'deleted');
    assert.equal(await getCommentCount(id), replies);
  }
});
