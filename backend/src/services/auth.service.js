import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';

const SESSION_LENGTH_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const DUPLICATE_KEY = 11000; // MongoDB's error code for a broken unique index

const takenMessages = {
  email: "This email can't be used. If it is yours, log in instead.",
  username: 'This username is taken',
};

// Compared with when the email is unknown, see loginUser
const dummyHash = await bcrypt.hash(randomBytes(16).toString('hex'), env.bcryptCost);

export async function registerUser({ email, username, displayName, password }) {
  const passwordHash = await bcrypt.hash(password, env.bcryptCost);

  try {
    return await User.create({ email, username, displayName, passwordHash });
  } catch (err) {
    // The database decides about duplicates. If we looked first, two people
    // could register the same name at the same moment.
    if (err.code === DUPLICATE_KEY) {
      const field = Object.keys(err.keyPattern)[0];
      throw new AppError(409, 'CONFLICT', 'Check the marked fields.', { [field]: takenMessages[field] });
    }
    throw err;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  // Always compare with something. Without this the answer for an unknown
  // email would be faster, and would reveal which emails have an account.
  const isCorrect = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);

  if (user && isCorrect && user.status === 'suspended') {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended.');
  }
  if (!user || !isCorrect || user.status !== 'active') {
    throw new AppError(401, 'WRONG_LOGIN', 'Email or password is wrong.');
  }
  return user;
}

// The token is long and random, so a fast hash is enough. Passwords need
// slow bcrypt, because people choose ones that can be guessed.
function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

// Returns the secret for the cookie. It can't be read again later.
export async function createSession(userId, userAgent) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_LENGTH_MS);

  await Session.create({ tokenHash: hashToken(token), userId, expiresAt, userAgent: userAgent?.slice(0, 300) });
  return { token, expiresAt };
}

// Returns { id, expiresAt, user }, or null when nobody is logged in with this token
export async function findActiveSession(token) {
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
  if (!session) {
    return null;
  }
  const user = await User.findOne({ _id: session.userId, status: 'active' });
  return user ? { id: session.id, expiresAt: session.expiresAt, user } : null;
}

// Returns the id of the deleted session, or null if there was none
export async function deleteSession(token) {
  const session = await Session.findOneAndDelete({ tokenHash: hashToken(token) });
  return session?.id ?? null;
}

// Logs the person out everywhere, so someone who knew the old password is out too
export async function setPassword(userId, password) {
  const passwordHash = await bcrypt.hash(password, env.bcryptCost);
  await User.updateOne({ _id: userId }, { passwordHash });
  await Session.deleteMany({ userId });
}
