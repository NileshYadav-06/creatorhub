import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Session } from '../src/models/Session.js';
import { startSockets } from '../src/sockets/index.js';
import { getCookie, post, registerAccount } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

const app = createApp();
const server = createServer(app);
const openSockets = [];
let io;

before(async () => {
  io = startSockets(server);
  server.listen(0);
  await once(server, 'listening');
});
after(async () => {
  openSockets.forEach((socket) => socket.close());
  await io.close();
});

function open({ cookie = '', origin = env.frontendOrigin, transports = ['websocket'], ...options } = {}) {
  const socket = connect(`http://127.0.0.1:${server.address().port}`, {
    transports,
    extraHeaders: { origin, cookie },
    reconnection: false,
    forceNew: true,
    ...options,
  });
  openSockets.push(socket);
  return socket;
}

async function getConnectError(options) {
  const socket = open(options);
  return Promise.race([
    once(socket, 'connect_error').then(([error]) => error),
    once(socket, 'connect').then(() => assert.fail('The connection should have been refused')),
  ]);
}

// Resolves with the server side of the next connection
async function openAndGetServerSide(options) {
  const serverSide = once(io, 'connection');
  const socket = open(options);
  await once(socket, 'connect');
  return { socket, serverSocket: (await serverSide)[0] };
}

test('a logged-in user can connect, and the server knows who it is', async () => {
  const { cookie, user } = await registerAccount(app);
  // The browser claims to be someone else. The server must ignore that.
  const { serverSocket } = await openAndGetServerSide({ cookie, auth: { userId: 'someone-else' } });

  assert.equal(serverSocket.data.user.id, user.id);
  assert.ok(serverSocket.rooms.has(`user:${user.id}`));
  assert.ok(!serverSocket.rooms.has('user:someone-else'));
});

test('connections without a valid session are refused', async () => {
  assert.equal((await getConnectError()).message, 'NOT_LOGGED_IN');
  assert.equal((await getConnectError({ cookie: 'creatorhub_session=invented' })).message, 'NOT_LOGGED_IN');

  const { cookie, user } = await registerAccount(app);
  await Session.updateOne({ userId: user.id }, { expiresAt: new Date(Date.now() - 1000) });
  assert.equal((await getConnectError({ cookie })).message, 'NOT_LOGGED_IN');
});

test('another website can not connect with the cookie of our user', async () => {
  const { cookie } = await registerAccount(app);

  for (const transports of [['websocket'], ['polling']]) {
    const error = await getConnectError({ cookie, origin: 'https://evil.example', transports });
    assert.notEqual(error.message, 'NOT_LOGGED_IN'); // refused even before the login check
  }
});

test('logout disconnects this session, but not another device', async () => {
  const { values, cookie: phone } = await registerAccount(app);
  const laptop = getCookie(await post(app, '/auth/login', values));
  const phoneSocket = (await openAndGetServerSide({ cookie: phone })).socket;
  const laptopSocket = (await openAndGetServerSide({ cookie: laptop })).socket;

  const disconnected = once(phoneSocket, 'disconnect');
  await post(app, '/auth/logout', undefined, { cookie: phone });
  await disconnected;

  assert.equal(phoneSocket.connected, false);
  assert.equal(laptopSocket.connected, true);
});

test('an open connection ends when its session expires', async () => {
  const { cookie, user } = await registerAccount(app);
  await Session.updateOne({ userId: user.id }, { expiresAt: new Date(Date.now() + 400) });

  const { socket } = await openAndGetServerSide({ cookie });
  if (socket.connected) {
    await once(socket, 'disconnect');
  }
  assert.equal(socket.connected, false);
});
