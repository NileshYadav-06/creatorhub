import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { readSessionCookie } from '../lib/sessionCookie.js';
import { findActiveSession } from '../services/auth.service.js';
import { getChatPartnerIds } from '../services/conversation.service.js';
import { emitTo, setIo, userRoom } from './emitter.js';
import { registerMessageEvents } from './messageEvents.js';
import { addConnection, isOnline, removeConnection } from './presence.js';

const SESSION_CHECK_INTERVAL = 60_000;

let io = null;

// Browsers don't apply their cross-origin rules to WebSockets. Without this
// check, any website could open a connection with the login of our user.
function allowRequest(req, callback) {
  callback(null, req.headers.origin === env.frontendOrigin);
}

// Runs once for each new connection, before any event is accepted
async function requireLogin(socket, next) {
  try {
    const token = readSessionCookie(socket.request);
    const session = token ? await findActiveSession(token) : null;
    if (!session) {
      return next(new Error('NOT_LOGGED_IN'));
    }
    socket.data.token = token;
    socket.data.session = session;
    socket.data.user = session.user;
    next();
  } catch (err) {
    console.error('[error] socket login:', err);
    next(new Error('INTERNAL_ERROR'));
  }
}

async function disconnectIfLoggedOut(socket) {
  const session = await findActiveSession(socket.data.token).catch(() => null);
  if (!session) {
    socket.disconnect(true);
  }
}

async function tellChatPartners(user, event) {
  const partnerIds = await getChatPartnerIds(user);
  if (partnerIds.length > 0) {
    emitTo(partnerIds.map(userRoom), event, { userId: user.id });
  }
}

function trackPresence(socket, user) {
  const handleError = (err) => console.error('[error] presence:', err.name);

  if (addConnection(user.id)) {
    tellChatPartners(user, 'user_online').catch(handleError);
  }
  socket.on('disconnect', () => {
    if (!removeConnection(user.id)) {
      return;
    }
    // Wait a moment, because a page reload also closes the connection
    setTimeout(() => {
      if (!isOnline(user.id)) {
        tellChatPartners(user, 'user_offline').catch(handleError);
      }
    }, env.offlineDelayMs).unref();
  });
}

async function handleConnection(socket) {
  const { session, user } = socket.data;
  socket.join([userRoom(user.id), `session:${session.id}`]);
  registerMessageEvents(socket);
  trackPresence(socket, user);

  // A connection can stay open for days, so it has to end with its session
  const timer = setTimeout(() => socket.disconnect(true), session.expiresAt - Date.now());
  // Also notice a new password or a suspended account
  const interval = setInterval(() => disconnectIfLoggedOut(socket), SESSION_CHECK_INTERVAL);
  socket.on('disconnect', () => {
    clearTimeout(timer);
    clearInterval(interval);
  });

  // A logout between the login check and joining the room would miss this
  // connection, so we look once more
  await disconnectIfLoggedOut(socket);
}

export function startSockets(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.frontendOrigin, credentials: true },
    allowRequest,
    maxHttpBufferSize: 100_000, // bytes per message
    serveClient: false,
  });
  setIo(io);
  io.engine.use(cookieParser());
  io.use(requireLogin);
  io.on('connection', handleConnection);
  return io;
}

// After a logout: ends the live connections of this session, in all its tabs
export function disconnectSession(sessionId) {
  io?.in(`session:${sessionId}`).disconnectSockets(true);
}
