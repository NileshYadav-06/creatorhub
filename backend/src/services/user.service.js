import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { toProfile, toUserPreview } from '../lib/userFields.js';
import { Block } from '../models/Block.js';
import { Follow } from '../models/Follow.js';
import { User } from '../models/User.js';
import { getHiddenUserIds, isBlockedBetween } from '../policies/blocks.js';
import { removeDeletingMedia, swapPictures } from './media.service.js';

function createNotFoundError() {
  return new AppError(404, 'NOT_FOUND', "This profile isn't available.");
}

async function findActiveUser(username) {
  const user = await User.findOne({ username: username.toLowerCase(), status: 'active' });
  if (!user) {
    throw createNotFoundError();
  }
  return user;
}

// Finds a user that this viewer may see. A block looks exactly like a
// username that doesn't exist, so nobody learns that they were blocked.
export async function findVisibleUser(username, viewer) {
  const user = await findActiveUser(username);
  if (viewer && (await isBlockedBetween(viewer._id, user._id))) {
    throw createNotFoundError();
  }
  return user;
}

export async function getProfile(username, viewer) {
  const user = await findActiveUser(username);
  if (!viewer) {
    return { ...toProfile(user), isOwn: false, isFollowing: false, isBlocked: false };
  }

  // People who blocked someone still see the name, so they can undo it
  if (await Block.exists({ blockerId: viewer._id, blockedId: user._id })) {
    return { username: user.username, displayName: user.displayName, isOwn: false, isFollowing: false, isBlocked: true };
  }
  if (await Block.exists({ blockerId: user._id, blockedId: viewer._id })) {
    throw createNotFoundError();
  }

  const isFollowing = await Follow.exists({ followerId: viewer._id, followingId: user._id });
  return {
    ...toProfile(user),
    isOwn: user._id.equals(viewer._id),
    isFollowing: isFollowing !== null,
    isBlocked: false,
  };
}

export async function updateProfile(userId, changes) {
  let replacedIds;

  const updatedUser = await mongoose.connection.transaction(async () => {
    const user = await User.findById(userId);
    replacedIds = await swapPictures(user, changes, { uploaderId: userId });
    user.set(changes);
    return user.save();
  });

  await removeDeletingMedia({ _id: replacedIds });
  return updatedUser;
}

export async function toPeople(users, viewer) {
  const ids = users.map((user) => user._id);
  const follows = viewer ? await Follow.find({ followerId: viewer._id, followingId: ids }).lean() : [];
  const followedIds = new Set(follows.map((follow) => String(follow.followingId)));

  return users.map((user) => ({
    ...toUserPreview(user),
    isOwn: Boolean(viewer?._id.equals(user._id)),
    isFollowing: followedIds.has(String(user._id)),
  }));
}

// Loads the users of one page of follows. Suspended users are left out.
async function toPeopleList({ items, nextCursor }, field, viewer) {
  const users = await User.find({ _id: items.map((item) => item[field]), status: 'active' });
  const usersById = new Map(users.map((user) => [user.id, user]));
  const usersInOrder = items.map((item) => usersById.get(String(item[field]))).filter(Boolean);
  return { items: await toPeople(usersInOrder, viewer), nextCursor };
}

export async function listFollowers(username, viewer, page) {
  const user = await findVisibleUser(username, viewer);
  const hiddenIds = await getHiddenUserIds(viewer);
  const follows = await findPage(Follow, { followingId: user._id, followerId: { $nin: hiddenIds } }, page);
  return toPeopleList(follows, 'followerId', viewer);
}

export async function listFollowing(username, viewer, page) {
  const user = await findVisibleUser(username, viewer);
  const hiddenIds = await getHiddenUserIds(viewer);
  const follows = await findPage(Follow, { followerId: user._id, followingId: { $nin: hiddenIds } }, page);
  return toPeopleList(follows, 'followingId', viewer);
}
