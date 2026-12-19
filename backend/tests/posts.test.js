import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Community } from '../src/models/Community.js';
import { Media } from '../src/models/Media.js';
import { Post } from '../src/models/Post.js';
import { updateCommunity } from '../src/services/community.service.js';
import { createPost } from '../src/services/post.service.js';
import { addMember, createAccount, createWithOwner } from './helpers/accounts.js';
import { del, get, patch, pngImage, post, upload } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';
import { fileExists, getStorageKey, mp4Video, uploadForPost, webmVideo } from './helpers/media.js';

useTestDatabase();
const app = createApp();

function getIds(response) {
  return response.body.items.map((item) => item.id);
}

test('a text post appears on the profile of its author', async () => {
  const author = await createAccount();
  const values = { text: ' Hello\r\n\r\n\r\nworld ', tags: ['#Film', 'film', 'Öl_1'] };
  const response = await post(app, '/posts', values, { cookie: author.cookie });

  assert.equal(response.status, 201);
  assert.equal(response.body.type, 'text');
  assert.equal(response.body.text, 'Hello\n\nworld');
  assert.deepEqual(response.body.tags, ['film', 'öl_1']);
  assert.equal(response.body.community, null);
  assert.equal(response.body.isOwn, true);

  const seenByVisitor = await get(app, `/posts/${response.body.id}`);
  assert.equal(seenByVisitor.status, 200);
  assert.equal(seenByVisitor.body.isOwn, false);
  assert.deepEqual(Object.keys(seenByVisitor.body.author).sort(), ['avatarId', 'displayName', 'username']);
  assert.ok(!seenByVisitor.text.includes('@example.com'));

  assert.deepEqual(getIds(await get(app, `/users/${author.username}/posts`)), [response.body.id]);
});

test('pictures and videos decide the type of the post, and keep their order', async () => {
  const author = await createAccount();
  const files = [await uploadForPost(app, author.cookie), await uploadForPost(app, author.cookie)].reverse();
  const pictures = await post(app, '/posts', { media: files }, { cookie: author.cookie });
  assert.equal(pictures.status, 201);
  assert.equal(pictures.body.type, 'image');
  assert.deepEqual(
    pictures.body.media.map((item) => item.id),
    files.map((file) => file.id),
  );
  assert.equal(pictures.body.media[0].altText, 'A test picture');

  const videos = { 'video/mp4': mp4Video, 'video/webm': webmVideo };
  for (const [mimeType, video] of Object.entries(videos)) {
    const file = await uploadForPost(app, author.cookie, video);
    const response = await post(app, '/posts', { text: 'Watch this', media: [file] }, { cookie: author.cookie });
    assert.equal(response.body.type, 'video');
    assert.equal((await get(app, `/media/${file.id}`)).headers['content-type'], mimeType);
  }
});

test('a video can be loaded in parts, so people can jump in it', async () => {
  const author = await createAccount();
  const file = await uploadForPost(app, author.cookie, mp4Video);
  await post(app, '/posts', { media: [file] }, { cookie: author.cookie });

  const part = await get(app, `/media/${file.id}`).set('Range', 'bytes=4-7');
  assert.equal(part.status, 206);
  assert.equal(part.headers['content-range'], `bytes 4-7/${mp4Video.length}`);
  assert.equal(part.body.toString(), 'ftyp');
});

test('wrong posts are refused with a message for the right field', async () => {
  const author = await createAccount();
  const picture = await uploadForPost(app, author.cookie);
  const video = await uploadForPost(app, author.cookie, mp4Video);
  const secondVideo = await uploadForPost(app, author.cookie, mp4Video);
  const missing = { ...picture, id: '000000000000000000000000' };

  const cases = [
    [{}, 'text'],
    [{ text: '  \n ' }, 'text'],
    [{ text: 'x'.repeat(5001) }, 'text'],
    [{ text: { $ne: null } }, 'text'],
    [{ text: 'a', tags: ['x'.repeat(31)] }, 'tags'],
    [{ text: 'a', tags: ['two words'] }, 'tags'],
    [{ text: 'a', tags: ['one', 'two', 'three', 'four', 'five', 'six'] }, 'tags'],
    [{ media: [picture, video] }, 'media'],
    [{ media: [video, secondVideo] }, 'media'],
    [{ media: [picture, picture] }, 'media'],
    [{ media: [missing] }, 'media'],
    [{ media: Array(5).fill(picture) }, 'media'],
    [{ media: [{ ...picture, width: 0 }] }, 'media'],
    [{ media: [{ ...picture, altText: 'x'.repeat(301) }] }, 'media'],
  ];
  for (const [values, field] of cases) {
    const response = await post(app, '/posts', values, { cookie: author.cookie });
    assert.equal(response.status, 400, JSON.stringify(values).slice(0, 80));
    const names = Object.keys(response.body.error.fields);
    assert.ok(names.length > 0 && names.every((name) => name.split('.')[0] === field));
  }
  assert.equal((await post(app, '/posts', { text: 'Hello' })).status, 401);

  // Nothing was published, and the files can still be used
  assert.equal(await Post.countDocuments({ authorId: author.id }), 0);
  assert.equal((await post(app, '/posts', { media: [picture] }, { cookie: author.cookie })).status, 201);
});

test('files of others, used files and avatars can not be attached', async () => {
  const owner = await createAccount();
  const thief = await createAccount();
  const file = await uploadForPost(app, owner.cookie);
  assert.equal((await post(app, '/posts', { media: [file] }, { cookie: thief.cookie })).status, 400);

  assert.equal((await post(app, '/posts', { media: [file] }, { cookie: owner.cookie })).status, 201);
  assert.equal((await post(app, '/posts', { media: [file] }, { cookie: owner.cookie })).status, 400);

  const { body: avatar } = await upload(app, pngImage, { cookie: owner.cookie, purpose: 'avatar' });
  const withAvatar = { media: [{ ...file, id: avatar.id }] };
  assert.equal((await post(app, '/posts', withAvatar, { cookie: owner.cookie })).status, 400);
  // And a file for a post can't become an avatar
  const postFile = await uploadForPost(app, owner.cookie);
  assert.equal((await patch(app, '/users/me', { avatarId: postFile.id }, { cookie: owner.cookie })).status, 400);
});

test('publishing the same file several times at once creates one post', async () => {
  const author = await createAccount();
  const file = await uploadForPost(app, author.cookie);
  const publish = () => createPost(author.document, { text: '', tags: [], media: [file] });
  const results = await Promise.allSettled([publish(), publish(), publish(), publish()]);

  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  const saved = await Post.find({ authorId: author.id });
  assert.equal(saved.length, 1);
  assert.equal(String((await Media.findById(file.id)).postId), saved[0].id);
});

test('only active members write in a community, and not when it is archived', async () => {
  const { slug, path, owner } = await createWithOwner();
  const write = ({ cookie }) => post(app, '/posts', { text: 'Hello', communitySlug: slug }, { cookie });

  assert.equal((await write(await addMember(slug))).status, 201);
  assert.equal((await write(owner)).status, 201);
  assert.equal((await write(await createAccount())).status, 403);
  assert.equal((await write(await addMember(slug, { status: 'pending' }))).status, 403);
  assert.equal((await write(await addMember(slug, { status: 'banned' }))).status, 403);
  const unknown = await post(app, '/posts', { text: 'Hello', communitySlug: 'nothing-here' }, { cookie: owner.cookie });
  assert.equal(unknown.status, 404);

  await post(app, `${path}/archive`, undefined, { cookie: owner.cookie });
  assert.equal((await write(owner)).status, 409);
  assert.equal((await get(app, path)).body.postCount, 2);
  assert.equal(getIds(await get(app, `${path}/posts`)).length, 2); // it can still be read
});

test('a post that fails leaves no post, and its file can be used again', async () => {
  const outsider = await createAccount();
  const { slug } = await createWithOwner();
  const file = await uploadForPost(app, outsider.cookie);

  const failed = await post(app, '/posts', { media: [file], communitySlug: slug }, { cookie: outsider.cookie });
  assert.equal(failed.status, 403);
  assert.equal((await Media.findById(file.id)).status, 'temporary');
  assert.equal((await post(app, '/posts', { media: [file] }, { cookie: outsider.cookie })).status, 201);
});

test('authors edit their own posts, and nobody else can', async () => {
  const author = await createAccount();
  const other = await createAccount();
  const file = await uploadForPost(app, author.cookie);
  const { body: created } = await post(app, '/posts', { text: 'First', media: [file] }, { cookie: author.cookie });
  const path = `/posts/${created.id}`;

  const changes = { text: '', tags: ['new'], media: [{ id: file.id, altText: 'Better words' }] };
  const edited = await patch(app, path, changes, { cookie: author.cookie });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.text, ''); // fine, because there is a picture
  assert.deepEqual(edited.body.tags, ['new']);
  assert.equal(edited.body.media[0].altText, 'Better words');
  assert.equal(edited.body.media[0].width, 800);
  assert.ok(edited.body.editedAt);

  assert.equal((await patch(app, path, { text: 'Stolen' }, { cookie: other.cookie })).status, 403);
  assert.equal((await del(app, path, { cookie: other.cookie })).status, 403);
  assert.equal((await patch(app, path, { text: 'Stolen' })).status, 401);
  assert.equal((await del(app, path)).status, 401);

  // Protected fields are ignored
  const protectedFields = { authorId: other.id, status: 'removed', visibility: 'community', type: 'text' };
  await patch(app, path, protectedFields, { cookie: author.cookie });
  const saved = await Post.findById(created.id);
  assert.equal(String(saved.authorId), author.id);
  assert.equal(saved.status, 'published');
  assert.equal(saved.visibility, 'public');
  assert.equal(saved.type, 'image');

  const { body: text } = await post(app, '/posts', { text: 'Only text' }, { cookie: author.cookie });
  assert.equal((await patch(app, `/posts/${text.id}`, { text: ' ' }, { cookie: author.cookie })).status, 400);
});

test('deleting removes the text, the files and one from the number', async () => {
  const { slug, path } = await createWithOwner();
  const author = await addMember(slug);
  const file = await uploadForPost(app, author.cookie);
  const storageKey = await getStorageKey(file.id);
  const values = { text: 'A secret', tags: ['secret'], media: [file], communitySlug: slug };
  const { body: created } = await post(app, '/posts', values, { cookie: author.cookie });
  assert.equal(await fileExists(storageKey), true);

  const remove = () => del(app, `/posts/${created.id}`, { cookie: author.cookie });
  const statuses = (await Promise.all([remove(), remove()])).map((response) => response.status).sort();
  assert.deepEqual(statuses, [204, 404]);

  assert.equal((await get(app, `/posts/${created.id}`, { cookie: author.cookie })).status, 404);
  assert.equal((await get(app, `/media/${file.id}`, { cookie: author.cookie })).status, 404);
  assert.equal(await fileExists(storageKey), false);
  assert.equal((await get(app, path)).body.postCount, 0);
  assert.ok(!JSON.stringify(await Post.findById(created.id)).includes('secret'));
});

test('after leaving, authors can still delete their posts but not edit them', async () => {
  const { slug, path } = await createWithOwner({ visibility: 'private' });
  const author = await addMember(slug);
  const { body: created } = await post(app, '/posts', { text: 'Bye', communitySlug: slug }, { cookie: author.cookie });
  await del(app, `${path}/membership`, { cookie: author.cookie });

  assert.equal((await get(app, `/posts/${created.id}`, { cookie: author.cookie })).status, 200);
  assert.equal((await patch(app, `/posts/${created.id}`, { text: 'New' }, { cookie: author.cookie })).status, 403);
  assert.equal((await del(app, `/posts/${created.id}`, { cookie: author.cookie })).status, 204);
});

test('deleting a community deletes its posts and their files, but no other posts', async () => {
  const { slug, path, name, owner } = await createWithOwner();
  const file = await uploadForPost(app, owner.cookie);
  const storageKey = await getStorageKey(file.id);
  const inside = await post(app, '/posts', { media: [file], communitySlug: slug }, { cookie: owner.cookie });
  const outsideFile = await uploadForPost(app, owner.cookie);
  const outside = await post(app, '/posts', { media: [outsideFile] }, { cookie: owner.cookie });

  assert.equal((await del(app, path, { cookie: owner.cookie, body: { confirmName: name } })).status, 204);
  assert.equal((await get(app, `/posts/${inside.body.id}`, { cookie: owner.cookie })).status, 404);
  assert.equal(await Media.countDocuments({ _id: file.id }), 0);
  assert.equal(await fileExists(storageKey), false);
  assert.equal((await get(app, `/posts/${outside.body.id}`)).status, 200);
  assert.equal(await fileExists(await getStorageKey(outsideFile.id)), true);
});

test('writing while the community becomes private never leaves a public post', async () => {
  for (let i = 0; i < 10; i += 1) {
    const { slug, owner } = await createWithOwner();
    const member = await addMember(slug);
    await Promise.allSettled([
      createPost(member.document, { text: 'Hello', tags: [], media: [], communitySlug: slug }),
      updateCommunity(slug, owner.document, { visibility: 'private' }),
    ]);
    const community = await Community.findOne({ slug });
    assert.equal(community.visibility, 'private');
    assert.equal(await Post.countDocuments({ communityId: community._id, visibility: 'public' }), 0);
    assert.equal(await Post.countDocuments({ communityId: community._id }), community.postCount);
  }
});

test('lists of posts come in pages without duplicates', async () => {
  const author = await createAccount();
  const write = (text) => createPost(author.document, { text, tags: [], media: [] });
  const ids = [];
  for (let i = 0; i < 5; i += 1) {
    ids.unshift((await write(`Post ${i}`)).id);
  }

  const path = `/users/${author.username}/posts?limit=2`;
  const first = await get(app, path);
  await write('In between');
  const second = await get(app, `${path}&cursor=${first.body.nextCursor}`);
  const third = await get(app, `${path}&cursor=${second.body.nextCursor}`);

  assert.deepEqual([first, second, third].flatMap(getIds), ids);
  assert.equal(third.body.nextCursor, null);
});

test('uploads for posts check the real type and the limit of each kind', async () => {
  const { cookie } = await createAccount();
  const send = (buffer, purpose = 'post') => upload(app, buffer, { cookie, purpose, filename: 'file.mp4' });

  const refusedFiles = {
    'photo of an iPhone (heic)': Buffer.from('00000018667479706865696300000000', 'hex'),
    'QuickTime (mov)': Buffer.from('00000014667479707174202000000000', 'hex'),
    'Matroska (mkv)': Buffer.from('1a45dfa3a34286810142f7810142f2810442f381084282886d6174726f736b61', 'hex'),
    'web page': Buffer.from('<html></html>'),
    zeros: Buffer.alloc(100),
  };
  for (const [name, buffer] of Object.entries(refusedFiles)) {
    assert.equal((await send(buffer)).status, 415, name);
  }
  assert.equal((await send(mp4Video, 'avatar')).status, 415); // a video is no avatar

  const eightMb = Buffer.alloc(env.maxPostImageMb * 1024 * 1024);
  const largePicture = await send(Buffer.concat([pngImage, eightMb]));
  assert.equal(largePicture.status, 413);
  assert.match(largePicture.body.error.message, /8 MB/);
  // The same size is fine for a video
  assert.equal((await send(Buffer.concat([mp4Video, eightMb]))).status, 201);
  const largeVideo = Buffer.concat([mp4Video, Buffer.alloc(env.maxVideoMb * 1024 * 1024)]);
  assert.equal((await send(largeVideo)).status, 413);
});
