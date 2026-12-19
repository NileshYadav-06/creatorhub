import mongoose from 'mongoose';
import { createOnce } from '../lib/createOnce.js';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { toUserPreview } from '../lib/userFields.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { User } from '../models/User.js';
import { getHiddenUserIds } from '../policies/blocks.js';
import { canManage, canModerate, canSeeInside } from '../policies/communities.js';
import { checkNotArchived, findCommunity } from './community.service.js';

function changeMemberCount(communityId, amount) {
  return Community.updateOne({ _id: communityId }, { $inc: { memberCount: amount } });
}

async function getState(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  return {
    membership: membership && { role: membership.role, status: membership.status },
    memberCount: community.memberCount,
  };
}

// Public community: member at once. Private community: a request for the moderators.
export async function joinCommunity(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  checkNotArchived(community);
  if (membership?.status === 'banned') {
    throw new AppError(403, 'FORBIDDEN', "You can't join this community.");
  }

  if (!membership) {
    const { _id, visibility } = community;
    const isPublic = visibility === 'public';

    await createOnce(async () => {
      // This also checks that the community is still the same. The owner could
      // have made it private or archived it since we loaded it. A change to the
      // community is needed in both cases: if the owner changes it at this moment,
      // MongoDB then notices the conflict and runs one of the two again.
      const { matchedCount } = await Community.updateOne(
        { _id, visibility, status: 'active' },
        isPublic ? { $inc: { memberCount: 1 } } : { $set: { updatedAt: new Date() } },
      );
      if (matchedCount === 0) {
        throw new AppError(409, 'CONFLICT', 'This community has just changed. Load the page again.');
      }
      await CommunityMember.create({ communityId: _id, userId: viewer._id, status: isPublic ? 'active' : 'pending' });
    });
  }
  return getState(slug, viewer);
}

// Also takes back a request
export async function leaveCommunity(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (membership?.role === 'owner') {
    throw new AppError(409, 'CONFLICT', "The owner can't leave. You can archive or delete the community in its settings.");
  }
  // Leaving must not be a way to get rid of a ban
  if (membership?.status === 'banned') {
    throw new AppError(403, 'FORBIDDEN', 'You are banned from this community.');
  }

  await mongoose.connection.transaction(async () => {
    const deleted = await CommunityMember.findOneAndDelete({
      communityId: community._id,
      userId: viewer._id,
      role: { $ne: 'owner' },
      status: { $in: ['active', 'pending'] },
    });
    if (deleted?.status === 'active') {
      await changeMemberCount(community._id, -1);
    }
  });
  return getState(slug, viewer);
}

// The people of a page of memberships, with one query for all of them
async function toPeople({ items, nextCursor }, viewer) {
  const users = await User.find({ _id: items.map((item) => item.userId), status: 'active' });
  const usersById = new Map(users.map((user) => [user.id, user]));

  return {
    items: items
      .filter((item) => usersById.has(String(item.userId)))
      .map((item) => ({
        ...toUserPreview(usersById.get(String(item.userId))),
        role: item.role,
        isOwn: Boolean(viewer?._id.equals(item.userId)),
      })),
    nextCursor,
  };
}

export async function listMembers(slug, viewer, { role, ...page }) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (!canSeeInside(community, membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only members can see who is in this community.');
  }

  const filter = { communityId: community._id, status: 'active' };
  if (role === 'staff') {
    filter.role = { $in: ['owner', 'moderator'] };
  }
  // Moderators are responsible for everyone, also for people they have blocked
  if (!canModerate(membership)) {
    filter.userId = { $nin: await getHiddenUserIds(viewer) };
  }
  return toPeople(await findPage(CommunityMember, filter, page), viewer);
}

async function findCommunityToModerate(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (!canModerate(membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only moderators of this community can do this.');
  }
  return community;
}

export async function listRequests(slug, viewer, page) {
  const community = await findCommunityToModerate(slug, viewer);
  return toPeople(await findPage(CommunityMember, { communityId: community._id, status: 'pending' }, page), viewer);
}

async function findUserId(username) {
  const user = await User.findOne({ username: username.toLowerCase() });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', "This person isn't in the community.");
  }
  return user._id;
}

export async function decideRequest(slug, viewer, username, decision) {
  const community = await findCommunityToModerate(slug, viewer);
  checkNotArchived(community);
  const request = { communityId: community._id, userId: await findUserId(username), status: 'pending' };

  await mongoose.connection.transaction(async () => {
    // The condition "pending" matters: if two moderators decide at the same
    // time, only the first one changes something
    const isApproved = decision === 'approve';
    const result = isApproved
      ? await CommunityMember.updateOne(request, { status: 'active' })
      : await CommunityMember.deleteOne(request);

    if ((result.modifiedCount ?? result.deletedCount) === 0) {
      throw new AppError(404, 'NOT_FOUND', 'This request is no longer open.');
    }
    if (isApproved) {
      await changeMemberCount(community._id, 1);
    }
  });
}

export async function changeRole(slug, viewer, username, role) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (!canManage(membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only the owner can choose moderators.');
  }
  checkNotArchived(community);

  const userId = await findUserId(username);
  if (userId.equals(viewer._id)) {
    throw new AppError(409, 'CONFLICT', "You can't change your own role.");
  }
  const { matchedCount } = await CommunityMember.updateOne(
    { communityId: community._id, userId, status: 'active', role: { $ne: 'owner' } },
    { role },
  );
  if (matchedCount === 0) {
    throw new AppError(404, 'NOT_FOUND', "This person isn't in the community.");
  }
}
