import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Message } from '../src/models/Message.js';
import { startConversation } from '../src/services/conversation.service.js';
import { sendMessage } from '../src/services/message.service.js';
import { setPassword } from '../src/services/auth.service.js';
import { startSockets } from '../src/sockets/index.js';
import { createAccount } from './helpers/accounts.js';
import { get, put } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();
const server = createServer(app);
const sockets = [];
let io;

before(async () => {
  io = startSockets(server);
  server.listen(0);
  await once(server, 'listening');
});
after(async () => {
  sockets.forEach((socket) => socket.close());
  await io.close();
});

async function open({ cookie }) {
  const socket = connect(`http://127.0.0.1:${server.address().port}`, {
    transports: ['websocket'],
    extraHeaders: { origin: env.frontendOrigin, cookie },
    reconnection: false,
    forceNew: true,
  });
  sockets.push(socket);
  await once(socket, 'connect');
  return socket;
}

function send(socket, event, data) {
  return socket.timeout(3000).emitWithAck(event, data);
}

function nextEvent(socket, event) {
  return once(socket, event, { signal: AbortSignal.timeout(3000) }).then(([data]) => data);
}

// Collects events, to prove that something did NOT arrive
function collect(socket, event) {
  const events = [];
  socket.on(event, (data) => events.push(data));
  return events;
}

async function createChat() {
  const [maya, sam] = [await createAccount(), await createAccount()];
  const { id } = await startConversation(maya.document, sam.username);
  return { maya, sam, conversationId: id };
}

test('a message arrives live and is saved before it is confirmed', async () => {
  const { maya, sam, conversationId } = await createChat();
  const [mayaSocket, samSocket, secondTab] = [await open(maya), await open(sam), await open(sam)];
  const received = [nextEvent(samSocket, 'receive_message'), nextEvent(secondTab, 'receive_message')];

  const answer = await send(mayaSocket, 'send_message', { conversationId, clientMessageId: randomUUID(), text: 'Hello' });
  assert.equal(answer.ok, true);
  assert.equal((await Message.findById(answer.data.id)).text, 'Hello');
  for (const message of await Promise.all(received)) {
    assert.deepEqual(message, answer.data);
  }
});

test('outsiders get no access with any event', async () => {
  const { maya, sam, conversationId } = await createChat();
  const outsider = await open(await createAccount());
  const samSocket = await open(sam);
  await send(samSocket, 'join_conversation', { conversationId });
  const typing = collect(samSocket, 'typing_start');
  const messages = collect(outsider, 'receive_message');
  const { id: messageId } = await sendMessage(conversationId, maya.document, { text: 'Hi', clientMessageId: randomUUID() });

  const events = {
    join_conversation: { conversationId },
    send_message: { conversationId, clientMessageId: randomUUID(), text: 'Hi', senderId: maya.id },
    message_seen: { conversationId, messageId },
    typing_start: { conversationId },
  };
  for (const [event, data] of Object.entries(events)) {
    const answer = await send(outsider, event, data);
    assert.equal(answer.ok, false, event);
    assert.equal(answer.error.code, 'NOT_FOUND', event);
  }
  assert.equal(await Message.countDocuments({ conversationId }), 1);
  assert.deepEqual([typing.length, messages.length], [0, 0]);
});

test('wrong data gets an error and does not break the connection', async () => {
  const socket = await open(await createAccount());
  for (const data of [undefined, null, 'text', {}, { conversationId: { $ne: null } }]) {
    const answer = await send(socket, 'join_conversation', data);
    assert.equal(answer.error.code, 'VALIDATION_ERROR');
  }
  socket.emit('join_conversation'); // without a callback
  assert.equal((await send(socket, 'leave_conversation', { conversationId: '0'.repeat(24) })).ok, true);
});

test('typing and seen reach the other person', async () => {
  const { maya, sam, conversationId } = await createChat();
  const [mayaSocket, samSocket] = [await open(maya), await open(sam)];
  await send(mayaSocket, 'join_conversation', { conversationId });
  await send(samSocket, 'join_conversation', { conversationId });

  const typing = nextEvent(mayaSocket, 'typing_start');
  await send(samSocket, 'typing_start', { conversationId });
  assert.deepEqual(await typing, { conversationId, userId: sam.id });

  const { id: messageId } = await sendMessage(conversationId, maya.document, { text: 'Hi', clientMessageId: randomUUID() });
  const seen = nextEvent(mayaSocket, 'message_seen');
  await send(samSocket, 'message_seen', { conversationId, messageId });
  assert.deepEqual(await seen, { conversationId, userId: sam.id, messageId });
});

test('a block works during an open chat', async () => {
  const { maya, sam, conversationId } = await createChat();
  const [mayaSocket, samSocket] = [await open(maya), await open(sam)];
  await send(mayaSocket, 'join_conversation', { conversationId });
  await send(samSocket, 'join_conversation', { conversationId });
  const typing = collect(mayaSocket, 'typing_start');
  await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie });

  const message = await send(samSocket, 'send_message', { conversationId, clientMessageId: randomUUID(), text: 'Hi' });
  assert.equal(message.error.code, 'FORBIDDEN');
  assert.equal((await send(samSocket, 'typing_start', { conversationId })).ok, false);
  assert.equal(typing.length, 0);
});

test('after a lost connection the missed messages can be loaded', async () => {
  const { maya, sam, conversationId } = await createChat();
  const samSocket = await open(sam);
  const last = await sendMessage(conversationId, maya.document, { text: 'Seen', clientMessageId: randomUUID() });
  samSocket.close();
  for (const text of ['Missed 1', 'Missed 2']) {
    await sendMessage(conversationId, maya.document, { text, clientMessageId: randomUUID() });
  }

  const path = `/conversations/${conversationId}/messages?after=${last.id}`;
  const { body } = await get(app, path, { cookie: sam.cookie });
  assert.deepEqual(body.items.map((item) => item.text), ['Missed 1', 'Missed 2']);
});

test('chat partners see who is online, others do not', async () => {
  const { maya, sam, conversationId } = await createChat();
  await sendMessage(conversationId, maya.document, { text: 'Hi', clientMessageId: randomUUID() });
  const mayaSocket = await open(maya);
  const strangerEvents = collect(await open(await createAccount()), 'user_online');
  const isOnline = async () =>
    (await get(app, `/conversations/${conversationId}`, { cookie: maya.cookie })).body.isOnline;
  assert.equal(await isOnline(), false);

  const online = nextEvent(mayaSocket, 'user_online');
  const firstTab = await open(sam);
  assert.deepEqual(await online, { userId: sam.id });
  assert.equal(await isOnline(), true);
  assert.equal(strangerEvents.length, 0);

  // Closing one of two tabs changes nothing
  const offlineEvents = collect(mayaSocket, 'user_offline');
  const secondTab = await open(sam);
  firstTab.close();
  await wait(env.offlineDelayMs * 2);
  assert.equal(offlineEvents.length, 0);

  const offline = nextEvent(mayaSocket, 'user_offline');
  secondTab.close();
  assert.deepEqual(await offline, { userId: sam.id });
  assert.equal(await isOnline(), false);
});

test('a new password ends the live connection with the next event', async () => {
  const { maya, conversationId } = await createChat();
  const socket = await open(maya);
  const disconnected = once(socket, 'disconnect');
  await setPassword(maya.id, 'a brand new password');

  const answer = await send(socket, 'join_conversation', { conversationId });
  assert.equal(answer.error.code, 'NOT_LOGGED_IN');
  await disconnected;
});
