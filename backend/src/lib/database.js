import mongoose from 'mongoose';
import { env } from '../config/env.js';
// The models register themselves in Mongoose when they are loaded
import '../models/Block.js';
import '../models/Bookmark.js';
import '../models/Comment.js';
import '../models/Community.js';
import '../models/CommunityMember.js';
import '../models/Conversation.js';
import '../models/Follow.js';
import '../models/Like.js';
import '../models/Media.js';
import '../models/Message.js';
import '../models/Post.js';
import '../models/Session.js';
import '../models/User.js';

// A search with a field that isn't in the schema is a bug. Without this,
// Mongoose would ignore the field and return too many documents.
mongoose.set('strictQuery', 'throw');

// Everything inside mongoose.connection.transaction() takes part in the
// transaction by itself, so no query can be forgotten.
mongoose.set('transactionAsyncLocalStorage', true);

// Without a connection a query fails at once, instead of waiting for one
mongoose.set('bufferCommands', false);

export async function connectDatabase() {
  // Give up after 5 seconds instead of 30 when MongoDB is not running
  await mongoose.connect(env.databaseUrl, { serverSelectionTimeoutMS: 5000 });

  // Wait until all indexes exist. The unique ones protect us from duplicates.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}

// What Mongoose believes right now, without asking the database
export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}

// Really asks the database
export async function isDatabaseReachable() {
  if (!isDatabaseConnected()) {
    return false;
  }
  try {
    await mongoose.connection.db.admin().command({ ping: 1 }, { timeoutMS: 2000 });
    return true;
  } catch {
    return false;
  }
}
