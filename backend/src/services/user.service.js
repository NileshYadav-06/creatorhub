import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { toProfile, toUserPreview } from '../lib/userFields.js';
import { Block } from '../models/Block.js';
import { Follow } from '../models/Follow.js';
import { Media } from '../models/Media.js';
import { User } from '../models/User.js';
import { getHiddenUserIds, isBlockedBetween } from '../policies/blocks.js';
import { removeMedia } from './media.service.js';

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

// Checks that a new picture belongs to this user, and marks it as used.
// Both must be true, or people could use the private files of others.
async function attachPicture(mediaId, userId, purpose) {
  const { matchedCount } = await Media.updateOne(
    { _id: mediaId, ownerId: userId, purpose, status: 'temporary' },
    { status: 'attached' },
  );
  if (matchedCount === 0) {
    const field = `${purpose}Id`;
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', { [field]: 'Upload this picture again.' });
  }
}

export async function updateProfile(userId, changes) {
  let replacedIds = [];

  const updatedUser = await mongoose.connection.transaction(async () => {
    // A transaction can run again after a conflict, so it starts from zero
    replacedIds = [];
    const user = await User.findById(userId);

    for (const purpose of ['avatar', 'cover']) {
      const field = `${purpose}Id`;
      const newId = changes[field];
      const oldId = user[field];
      if (newId === undefined || String(newId) === String(oldId)) {
        continue; // not changed
      }
      if (newId) {
        await attachPicture(newId, userId, purpose);
      }
      if (oldId) {
        replacedIds.push(oldId);
        await Media.updateOne({ _id: oldId }, { status: 'temporary' });
      }
    }

    user.set(changes);
    return user.save();
  });

  // Files can't be part of a transaction. So the old ones are deleted only
  // when it is certain that nobody uses them any more.
  for (const media of await Media.find({ _id: replacedIds })) {
    await removeMedia(media);
  }
  return updatedUser;
}

// For the two lists below. The users come with one query for the whole page,
// not with one for each row ("N+1 problem").
async function toPeopleList({ items, nextCursor }, field, viewer) {
  const ids = items.map((item) => item[field]);
  const users = await User.find({ _id: ids, status: 'active' });
  const follows = viewer ? await Follow.find({ followerId: viewer._id, followingId: ids }).lean() : [];

  const usersById = new Map(users.map((user) => [user.id, user]));
  const followedIds = new Set(follows.map((follow) => String(follow.followingId)));

  return {
    items: ids
      .map(String)
      .filter((id) => usersById.has(id)) // a suspended person is left out
      .map((id) => ({
        ...toUserPreview(usersById.get(id)),
        isOwn: id === viewer?.id,
        isFollowing: followedIds.has(id),
      })),
    nextCursor,
  };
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
