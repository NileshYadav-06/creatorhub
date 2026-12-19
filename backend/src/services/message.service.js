import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { isBlockedBetween } from '../policies/blocks.js';
import { conversationRoom, emitTo, userRoom } from '../sockets/emitter.js';
import { findConversation, getOtherParticipant, toMessage } from './conversation.service.js';

const DUPLICATE_KEY = 11000;
const MAX_MESSAGES = 30;
const TIME_WINDOW = 10_000;

const sentMessages = new Map();

// At most 30 messages in 10 seconds, for REST and sockets together
function checkSpeed(userId) {
  const now = Date.now();
  let entry = sentMessages.get(userId);
  if (!entry || entry.startedAt < now - TIME_WINDOW) {
    entry = { startedAt: now, count: 0 };
    sentMessages.set(userId, entry);
  }
  entry.count += 1;
  if (entry.count > MAX_MESSAGES) {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'You are sending messages too fast. Wait a moment.');
  }
}

// Checks that the user takes part and may write to the other person
export async function findConversationToWrite(id, viewer) {
  const conversation = await findConversation(id, viewer);
  const otherId = getOtherParticipant(conversation, viewer._id).userId;
  const isActive = await User.exists({ _id: otherId, status: 'active' });
  if (!isActive || (await isBlockedBetween(viewer._id, otherId))) {
    throw new AppError(403, 'FORBIDDEN', "You can't send messages in this conversation.");
  }
  return conversation;
}

async function saveMessage(conversation, sender, { clientMessageId, text }) {
  return mongoose.connection.transaction(async () => {
    // Update the conversation first. Two messages at the same time then wait for
    // each other, so their ids are always in the right order.
    const messageId = new mongoose.Types.ObjectId();
    await Conversation.updateOne(
      { _id: conversation._id },
      { $set: { lastMessageId: messageId }, $inc: { 'participants.$[other].unreadCount': 1 } },
      { arrayFilters: [{ 'other.userId': { $ne: sender._id } }] },
    );
    return Message.create({
      _id: messageId,
      conversationId: conversation._id,
      senderId: sender._id,
      clientMessageId,
      text,
    });
  });
}

export async function sendMessage(conversationId, sender, values) {
  const conversation = await findConversationToWrite(conversationId, sender);
  checkSpeed(sender.id);

  let message;
  try {
    message = toMessage(await saveMessage(conversation, sender, values));
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) {
      throw err;
    }
    // Sent twice, for example after a lost connection
    const existing = await Message.findOne({
      conversationId: conversation._id,
      senderId: sender._id,
      clientMessageId: values.clientMessageId,
    });
    return toMessage(existing);
  }

  const rooms = conversation.participants.map((participant) => userRoom(participant.userId));
  emitTo(rooms, 'receive_message', message);
  return message;
}

// Newest first, or with "after" the oldest first
export async function listMessages(conversationId, viewer, { before, after, limit }) {
  const conversation = await findConversation(conversationId, viewer);
  const page = { cursor: after ?? before, limit, oldestFirst: Boolean(after) };
  const { items, nextCursor } = await findPage(Message, { conversationId: conversation._id }, page);
  return { items: items.map(toMessage), nextCursor };
}

export async function markAsRead(conversationId, viewer, messageId) {
  const { _id } = await findConversation(conversationId, viewer);
  if (!(await Message.exists({ _id: messageId, conversationId: _id }))) {
    throw new AppError(404, 'NOT_FOUND', 'This message does not exist.');
  }

  await mongoose.connection.transaction(async () => {
    const conversation = await Conversation.findById(_id);
    const own = conversation.participants.find((participant) => participant.userId.equals(viewer._id));
    if (own.lastReadMessageId && String(own.lastReadMessageId) >= messageId) {
      return; // already read
    }
    own.lastReadMessageId = messageId;
    own.unreadCount = await Message.countDocuments({
      conversationId: _id,
      senderId: { $ne: viewer._id },
      _id: { $gt: messageId },
    });
    await conversation.save();
  });

  const otherId = getOtherParticipant(await Conversation.findById(_id), viewer._id).userId;
  const rooms = [userRoom(viewer.id)];
  if (!(await isBlockedBetween(viewer._id, otherId))) {
    rooms.push(conversationRoom(_id));
  }
  emitTo(rooms, 'message_seen', { conversationId: String(_id), userId: viewer.id, messageId });
}
