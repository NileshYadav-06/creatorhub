import mongoose from 'mongoose';
import { createOnce } from '../lib/createOnce.js';
import { AppError } from '../lib/errors.js';
import { toUserPreview } from '../lib/userFields.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { getHiddenUserIds } from '../policies/blocks.js';
import { isOnline } from '../sockets/presence.js';
import { findVisibleUser } from './user.service.js';

export function toMessage(message) {
  return {
    id: String(message._id),
    conversationId: String(message.conversationId),
    senderId: String(message.senderId),
    clientMessageId: message.clientMessageId,
    text: message.text,
    createdAt: message.createdAt,
  };
}

export function getOtherParticipant(conversation, userId) {
  return conversation.participants.find((participant) => !participant.userId.equals(userId));
}

function getOwnParticipant(conversation, userId) {
  return conversation.participants.find((participant) => participant.userId.equals(userId));
}

// Only participants can find a conversation
export async function findConversation(id, viewer) {
  const conversation = mongoose.isObjectIdOrHexString(id)
    ? await Conversation.findOne({ _id: id, 'participants.userId': viewer._id })
    : null;
  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', "This conversation isn't available.");
  }
  return conversation;
}

async function toConversations(conversations, viewer) {
  const otherIds = conversations.map((item) => getOtherParticipant(item, viewer._id).userId);
  const [users, messages, hiddenIds] = await Promise.all([
    User.find({ _id: otherIds, status: 'active' }),
    Message.find({ _id: conversations.map((item) => item.lastMessageId) }),
    getHiddenUserIds(viewer),
  ]);
  const usersById = new Map(users.map((user) => [user.id, user]));
  const messagesById = new Map(messages.map((message) => [message.id, message]));
  const hidden = hiddenIds.map(String);

  return conversations.map((conversation) => {
    const other = getOtherParticipant(conversation, viewer._id);
    const user = usersById.get(String(other.userId));
    const lastMessage = messagesById.get(String(conversation.lastMessageId));
    const canSend = Boolean(user) && !hidden.includes(String(other.userId));
    return {
      id: String(conversation._id),
      otherUser: user ? { id: user.id, ...toUserPreview(user) } : null, // null: suspended or deleted
      canSend,
      isOnline: canSend && isOnline(other.userId),
      unreadCount: getOwnParticipant(conversation, viewer._id).unreadCount,
      otherLastReadId: other.lastReadMessageId && String(other.lastReadMessageId),
      lastMessage: lastMessage ? toMessage(lastMessage) : null,
    };
  });
}

// Returns the existing chat with this person, or creates a new one
export async function startConversation(viewer, username) {
  const user = await findVisibleUser(username, viewer);
  if (user._id.equals(viewer._id)) {
    throw new AppError(409, 'CONFLICT', "You can't write to yourself.");
  }

  const directKey = [viewer.id, user.id].sort().join('_');
  const participants = [{ userId: viewer._id }, { userId: user._id }];
  await createOnce(() => Conversation.create({ directKey, participants }));

  const conversation = await Conversation.findOne({ directKey });
  return (await toConversations([conversation], viewer))[0];
}

export async function getConversation(id, viewer) {
  const conversation = await findConversation(id, viewer);
  return (await toConversations([conversation], viewer))[0];
}

// Chats with the newest message first. Chats without a message are left out.
export async function listConversations(viewer, { cursor, limit }) {
  const conversations = await Conversation.find({
    'participants.userId': viewer._id,
    lastMessageId: cursor ? { $lt: cursor } : { $ne: null },
  })
    .sort({ lastMessageId: -1 })
    .limit(limit + 1);

  const items = conversations.slice(0, limit);
  const hasMore = conversations.length > limit;
  return {
    items: await toConversations(items, viewer),
    nextCursor: hasMore ? String(items.at(-1).lastMessageId) : null,
  };
}

export async function countUnreadConversations(viewer) {
  return Conversation.countDocuments({
    participants: { $elemMatch: { userId: viewer._id, unreadCount: { $gt: 0 } } },
  });
}

// People who should see when this user goes online or offline
export async function getChatPartnerIds(user) {
  const ids = await Conversation.distinct('participants.userId', {
    'participants.userId': user._id,
    lastMessageId: { $ne: null },
  });
  const hidden = (await getHiddenUserIds(user)).map(String);
  return ids.map(String).filter((id) => id !== user.id && !hidden.includes(id));
}
