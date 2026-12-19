import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { toUserPreview } from '../lib/userFields.js';
import { Block } from '../models/Block.js';
import { Follow } from '../models/Follow.js';
import { User } from '../models/User.js';
import { isBlockedBetween } from '../policies/blocks.js';
import { findVisibleUser } from './user.service.js';

const DUPLICATE_KEY = 11000;

// Runs "change" in a transaction. When the record is already there, nothing has
// to be done: a double click or a repeated request has the same result as one.
async function createOnce(change) {
  try {
    await mongoose.connection.transaction(change);
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) {
      throw err;
    }
  }
}

async function changeFollowCounts(followerId, followingId, amount) {
  await User.updateOne({ _id: followerId }, { $inc: { followingCount: amount } });
  await User.updateOne({ _id: followingId }, { $inc: { followerCount: amount } });
}

async function getFollowState(viewer, user) {
  const { followerCount } = await User.findById(user._id);
  const follow = await Follow.exists({ followerId: viewer._id, followingId: user._id });
  return { isFollowing: follow !== null, followerCount };
}

export async function follow(viewer, username) {
  const user = await findVisibleUser(username, viewer);
  if (user._id.equals(viewer._id)) {
    throw new AppError(409, 'CONFLICT', "You can't follow yourself.");
  }

  await createOnce(async () => {
    await Follow.create({ followerId: viewer._id, followingId: user._id });
    await changeFollowCounts(viewer._id, user._id, 1);
    // Maybe one of them blocked the other just now. blockUser also writes to both
    // users, so MongoDB lets only one of the two transactions win and runs the
    // other again. Then this check sees the block.
    if (await isBlockedBetween(viewer._id, user._id)) {
      throw new AppError(404, 'NOT_FOUND', "This profile isn't available.");
    }
  });
  return getFollowState(viewer, user);
}

export async function unfollow(viewer, username) {
  const user = await findVisibleUser(username, viewer);

  await mongoose.connection.transaction(async () => {
    const { deletedCount } = await Follow.deleteOne({ followerId: viewer._id, followingId: user._id });
    if (deletedCount === 1) {
      await changeFollowCounts(viewer._id, user._id, -1);
    }
  });
  return getFollowState(viewer, user);
}

// Not findVisibleUser: people may also block someone who has blocked them
async function findUserToBlock(viewer, username) {
  const user = await User.findOne({ username: username.toLowerCase() });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', "This profile isn't available.");
  }
  if (user._id.equals(viewer._id)) {
    throw new AppError(409, 'CONFLICT', "You can't block yourself.");
  }
  return user;
}

export async function blockUser(viewer, username) {
  const user = await findUserToBlock(viewer, username);

  await createOnce(async () => {
    await Block.create({ blockerId: viewer._id, blockedId: user._id });

    // Nobody follows the other any more
    const viewerFollowed = await Follow.deleteOne({ followerId: viewer._id, followingId: user._id });
    const userFollowed = await Follow.deleteOne({ followerId: user._id, followingId: viewer._id });

    // Always writes to both users, even when the counts stay the same, see follow()
    await User.updateOne(
      { _id: viewer._id },
      { $inc: { followingCount: -viewerFollowed.deletedCount, followerCount: -userFollowed.deletedCount } },
    );
    await User.updateOne(
      { _id: user._id },
      { $inc: { followingCount: -userFollowed.deletedCount, followerCount: -viewerFollowed.deletedCount } },
    );
  });
}

// The follows don't come back. Both can follow again if they want.
export async function unblockUser(viewer, username) {
  const user = await findUserToBlock(viewer, username);
  await Block.deleteOne({ blockerId: viewer._id, blockedId: user._id });
}

export async function listBlockedUsers(viewer, page) {
  const { items, nextCursor } = await findPage(Block, { blockerId: viewer._id }, page);
  const users = await User.find({ _id: items.map((block) => block.blockedId) });
  const usersById = new Map(users.map((user) => [user.id, user]));

  return {
    items: items
      .map((block) => usersById.get(String(block.blockedId)))
      .filter(Boolean)
      .map(toUserPreview),
    nextCursor,
  };
}
