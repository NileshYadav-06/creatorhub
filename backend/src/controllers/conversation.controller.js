import {
  countUnreadConversations,
  getConversation,
  listConversations,
  startConversation,
} from '../services/conversation.service.js';
import { listMessages, markAsRead, sendMessage } from '../services/message.service.js';

export async function showConversations(req, res) {
  res.json(await listConversations(req.user, req.filters));
}

export async function showUnreadCount(req, res) {
  res.json({ count: await countUnreadConversations(req.user) });
}

export async function start(req, res) {
  res.json(await startConversation(req.user, req.body.username));
}

export async function showConversation(req, res) {
  res.json(await getConversation(req.params.id, req.user));
}

export async function showMessages(req, res) {
  res.json(await listMessages(req.params.id, req.user, req.filters));
}

export async function send(req, res) {
  res.status(201).json(await sendMessage(req.params.id, req.user, req.body));
}

export async function read(req, res) {
  await markAsRead(req.params.id, req.user, req.body.messageId);
  res.status(204).end();
}
