import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { readSessionCookie } from '../lib/sessionCookie.js';
import { findActiveSession } from '../services/auth.service.js';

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

async function handleConnection(socket) {
  const { token, session, user } = socket.data;
  socket.join([`user:${user.id}`, `session:${session.id}`]);

  // A connection can stay open for days, so it has to end with its session
  const timer = setTimeout(() => socket.disconnect(true), session.expiresAt - Date.now());
  socket.on('disconnect', () => clearTimeout(timer));

  // A logout between the login check and joining the room would miss this
  // connection, so we look once more
  const isStillLoggedIn = await findActiveSession(token).catch(() => null);
  if (!isStillLoggedIn) {
    socket.disconnect(true);
  }
}

export function startSockets(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.frontendOrigin, credentials: true },
    allowRequest,
    maxHttpBufferSize: 100_000, // bytes per message
    serveClient: false,
  });
  io.engine.use(cookieParser());
  io.use(requireLogin);
  io.on('connection', handleConnection);
  return io;
}

// After a logout: ends the live connections of this session, in all its tabs
export function disconnectSession(sessionId) {
  io?.in(`session:${sessionId}`).disconnectSockets(true);
}
