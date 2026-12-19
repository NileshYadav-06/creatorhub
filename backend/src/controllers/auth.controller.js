import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../lib/sessionCookie.js';
import { toOwnUser } from '../lib/userFields.js';
import { createSession, deleteSession, loginUser, registerUser } from '../services/auth.service.js';
import { disconnectSession } from '../sockets/index.js';

async function startSession(req, res, user) {
  const { token, expiresAt } = await createSession(user.id, req.get('user-agent'));
  setSessionCookie(res, token, expiresAt);
}

// Creates the account and logs in right away
export async function register(req, res) {
  const user = await registerUser(req.body);
  await startSession(req, res, user);
  res.status(201).json(toOwnUser(user));
}

export async function login(req, res) {
  const user = await loginUser(req.body);
  await startSession(req, res, user);
  res.json(toOwnUser(user));
}

// Also works with an expired session, so nobody gets stuck
export async function logout(req, res) {
  const token = readSessionCookie(req);
  const sessionId = token ? await deleteSession(token) : null;
  if (sessionId) {
    disconnectSession(sessionId);
  }
  clearSessionCookie(res);
  res.status(204).end();
}

export function getCurrentUser(req, res) {
  res.json(toOwnUser(req.user));
}
