import { toOwnUser } from '../lib/userFields.js';
import { blockUser, follow, listBlockedUsers, unblockUser, unfollow } from '../services/social.service.js';
import { getProfile, listFollowers, listFollowing, updateProfile } from '../services/user.service.js';

export async function showProfile(req, res) {
  res.json(await getProfile(req.params.username, req.user));
}

export async function changeProfile(req, res) {
  const user = await updateProfile(req.user._id, req.body);
  res.json(toOwnUser(user));
}

export async function showFollowers(req, res) {
  res.json(await listFollowers(req.params.username, req.user, req.filters));
}

export async function showFollowing(req, res) {
  res.json(await listFollowing(req.params.username, req.user, req.filters));
}

export async function startFollowing(req, res) {
  res.json(await follow(req.user, req.params.username));
}

export async function stopFollowing(req, res) {
  res.json(await unfollow(req.user, req.params.username));
}

export async function block(req, res) {
  await blockUser(req.user, req.params.username);
  res.status(204).end();
}

export async function unblock(req, res) {
  await unblockUser(req.user, req.params.username);
  res.status(204).end();
}

export async function showBlockedUsers(req, res) {
  res.json(await listBlockedUsers(req.user, req.filters));
}
