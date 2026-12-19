import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { Conversation } from '../src/models/Conversation.js';
import { Message } from '../src/models/Message.js';
import { User } from '../src/models/User.js';
import { startConversation } from '../src/services/conversation.service.js';
import { sendMessage } from '../src/services/message.service.js';
import { createAccount } from './helpers/accounts.js';
import { get, post, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

async function createChat() {
  const [maya, sam] = [await createAccount(), await createAccount()];
  const { id } = await startConversation(maya.document, sam.username);
  return { maya, sam, id, path: `/conversations/${id}` };
}

function write(id, sender, text, clientMessageId = randomUUID()) {
  return sendMessage(id, sender.document, { text, clientMessageId });
}

function getTexts(response) {
  return response.body.items.map((item) => item.text);
}

test('two people always have the same conversation', async () => {
  const [maya, sam] = [await createAccount(), await createAccount()];
  const results = await Promise.all([
    startConversation(maya.document, sam.username),
    startConversation(sam.document, maya.username),
    startConversation(maya.document, sam.username),
  ]);
  assert.equal(new Set(results.map((item) => item.id)).size, 1);
  assert.equal(await Conversation.countDocuments({ 'participants.userId': maya.id }), 1);

  const response = await post(app, '/conversations', { username: sam.username }, { cookie: maya.cookie });
  assert.equal(response.body.id, results[0].id);
  assert.equal(response.body.otherUser.username, sam.username);
  assert.equal(response.body.otherUser.email, undefined);
});

test('messages are saved and have pages in both directions', async () => {
  const { maya, sam, id, path } = await createChat();
  const messages = [];
  for (let i = 1; i <= 5; i += 1) {
    messages.push(await write(id, i % 2 ? maya : sam, `Message ${i}`));
  }

  const newest = await get(app, `${path}/messages?limit=2`, { cookie: sam.cookie });
  assert.deepEqual(getTexts(newest), ['Message 5', 'Message 4']);
  const older = await get(app, `${path}/messages?limit=2&before=${newest.body.nextCursor}`, { cookie: sam.cookie });
  assert.deepEqual(getTexts(older), ['Message 3', 'Message 2']);
  const missed = await get(app, `${path}/messages?after=${messages[1].id}`, { cookie: sam.cookie });
  assert.deepEqual(getTexts(missed), ['Message 3', 'Message 4', 'Message 5']);
});

test('outsiders can not see, write or read a conversation', async () => {
  const { maya, id, path } = await createChat();
  const message = await write(id, maya, 'Secret');
  const body = { text: 'Hi', clientMessageId: randomUUID() };

  for (const [cookie, status] of [[(await createAccount()).cookie, 404], [undefined, 401]]) {
    const responses = [
      await get(app, path, { cookie }),
      await get(app, `${path}/messages`, { cookie }),
      await post(app, `${path}/messages`, body, { cookie }),
    ];
    for (const response of responses) {
      assert.equal(response.status, status);
      assert.ok(!response.text.includes('Secret'));
    }
  }
  const outsider = await createAccount();
  const own = await startConversation(outsider.document, maya.username);
  // A message of another conversation can't be used
  const { markAsRead } = await import('../src/services/message.service.js');
  await assert.rejects(markAsRead(own.id, outsider.document, message.id), { statusCode: 404 });
});

test('the same message sent twice is saved once', async () => {
  const { maya, sam, id } = await createChat();
  const clientMessageId = randomUUID();
  const results = await Promise.all([1, 2, 3].map(() => write(id, maya, 'Hello', clientMessageId)));

  assert.equal(new Set(results.map((message) => message.id)).size, 1);
  assert.equal(await Message.countDocuments({ conversationId: id }), 1);
  const list = await get(app, '/conversations', { cookie: sam.cookie });
  assert.equal(list.body.items[0].unreadCount, 1);
});

test('many messages at the same time are all saved in order', async () => {
  const { maya, sam, id } = await createChat();
  await Promise.all(Array.from({ length: 20 }, (_, i) => write(id, i % 2 ? maya : sam, `Message ${i}`)));

  assert.equal(await Message.countDocuments({ conversationId: id }), 20);
  const conversation = await Conversation.findById(id);
  const last = await Message.findOne({ conversationId: id }).sort({ _id: -1 });
  assert.equal(String(conversation.lastMessageId), last.id);
  assert.deepEqual(conversation.participants.map((participant) => participant.unreadCount), [10, 10]);
});

test('the list shows the newest chat first and counts unread messages', async () => {
  const { maya, sam, id, path } = await createChat();
  const tom = await createAccount();
  const second = await startConversation(tom.document, sam.username);
  await startConversation(await createAccount().then((user) => user.document), sam.username); // no message yet

  await write(id, maya, 'First');
  const message = await write(id, maya, 'Second');
  await write(second.id, tom, 'Hello');

  const list = await get(app, '/conversations', { cookie: sam.cookie });
  assert.deepEqual(list.body.items.map((item) => [item.lastMessage.text, item.unreadCount]), [['Hello', 1], ['Second', 2]]);
  const page = await get(app, '/conversations?limit=1', { cookie: sam.cookie });
  const next = await get(app, `/conversations?limit=1&cursor=${page.body.nextCursor}`, { cookie: sam.cookie });
  assert.deepEqual(next.body.items.map((item) => item.id), [id]);

  const getCount = async () => (await get(app, '/conversations/unread-count', { cookie: sam.cookie })).body.count;
  assert.equal(await getCount(), 2);
  const { status } = await put(app, `${path}/read`, { cookie: sam.cookie, body: { messageId: message.id } });
  assert.equal(status, 204);
  assert.equal(await getCount(), 1);
  assert.equal((await get(app, path, { cookie: maya.cookie })).body.otherLastReadId, message.id);
});

test('reading an older message does not go back', async () => {
  const { maya, sam, id, path } = await createChat();
  const first = await write(id, maya, 'One');
  const second = await write(id, maya, 'Two');
  const read = (messageId) => put(app, `${path}/read`, { cookie: sam.cookie, body: { messageId } });

  await read(second.id);
  await read(first.id);
  const { body } = await get(app, path, { cookie: maya.cookie });
  assert.equal(body.otherLastReadId, second.id);
  assert.equal((await get(app, path, { cookie: sam.cookie })).body.unreadCount, 0);
});

test('a block stops messages, but the history stays', async () => {
  const { maya, sam, id, path } = await createChat();
  await write(id, maya, 'Before');
  await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie });

  for (const sender of [maya, sam]) {
    const body = { text: 'Hi', clientMessageId: randomUUID() };
    assert.equal((await post(app, `${path}/messages`, body, { cookie: sender.cookie })).status, 403);
    assert.deepEqual(getTexts(await get(app, `${path}/messages`, { cookie: sender.cookie })), ['Before']);
    assert.equal((await get(app, path, { cookie: sender.cookie })).body.canSend, false);
  }
  const start = await post(app, '/conversations', { username: maya.username }, { cookie: sam.cookie });
  assert.equal(start.status, 404);
});

test('a suspended person disappears from the chat', async () => {
  const { maya, sam, id, path } = await createChat();
  await write(id, sam, 'Hello');
  await User.updateOne({ _id: sam.id }, { status: 'suspended' });

  const { body } = await get(app, path, { cookie: maya.cookie });
  assert.equal(body.otherUser, null);
  assert.equal(body.canSend, false);
});

test('wrong messages are refused', async () => {
  const { maya, path } = await createChat();
  const clientMessageId = randomUUID();
  const badBodies = [
    { clientMessageId, text: ' ' },
    { clientMessageId, text: 'x'.repeat(4001) },
    { clientMessageId, text: { $ne: null } },
    { clientMessageId: 'x', text: 'Hi' },
    { text: 'Hi' },
  ];
  for (const body of badBodies) {
    assert.equal((await post(app, `${path}/messages`, body, { cookie: maya.cookie })).status, 400);
  }
  const self = await post(app, '/conversations', { username: maya.username }, { cookie: maya.cookie });
  assert.equal(self.status, 409);
  assert.equal((await get(app, '/conversations/nothing', { cookie: maya.cookie })).status, 404);
});

test('sending too fast is stopped', async () => {
  const { maya, id } = await createChat();
  for (let i = 0; i < 30; i += 1) {
    await write(id, maya, `Message ${i}`);
  }
  await assert.rejects(write(id, maya, 'One too many'), { statusCode: 429 });
});
