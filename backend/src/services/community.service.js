import mongoose from 'mongoose';
import { toCommunity, toCommunityPreview } from '../lib/communityFields.js';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { Bookmark } from '../models/Bookmark.js';
import { Comment } from '../models/Comment.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Like } from '../models/Like.js';
import { Media } from '../models/Media.js';
import { Post } from '../models/Post.js';
import { canManage, canModerate, canSeeInside } from '../policies/communities.js';
import { removeDeletingMedia, swapPictures } from './media.service.js';
import { findVisibleUser } from './user.service.js';

const DUPLICATE_KEY = 11000;

// Returns the community and the membership of the viewer (or null). Everyone may
// know that a private community exists, so this doesn't check anything else.
export async function findCommunity(slug, viewer) {
  const community = await Community.findOne({ slug: slug.toLowerCase() });
  if (!community) {
    throw new AppError(404, 'NOT_FOUND', "This community doesn't exist.");
  }
  const membership = viewer && (await CommunityMember.findOne({ communityId: community._id, userId: viewer._id }));
  return { community, membership };
}

async function findCommunityToManage(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (!canManage(membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only the owner of this community can do this.');
  }
  return { community, membership };
}

// An archived community can only be read, reopened or deleted
export function checkNotArchived(community) {
  if (community.status === 'archived') {
    throw new AppError(409, 'CONFLICT', 'This community is archived.');
  }
}

export async function createCommunity(owner, values) {
  try {
    return await mongoose.connection.transaction(async () => {
      const community = await Community.create({ ...values, ownerId: owner._id, memberCount: 1 });
      const membership = await CommunityMember.create({
        communityId: community._id,
        userId: owner._id,
        role: 'owner',
        status: 'active',
      });
      return toCommunity(community, membership);
    });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) {
      throw new AppError(409, 'CONFLICT', 'Check the marked fields.', { slug: 'This address is taken' });
    }
    throw err;
  }
}

export async function getCommunity(slug, viewer) {
  const { community, membership } = await findCommunity(slug, viewer);
  const details = { ...toCommunity(community, membership), canSeeInside: canSeeInside(community, membership) };

  if (canModerate(membership)) {
    details.openRequestCount = await CommunityMember.countDocuments({ communityId: community._id, status: 'pending' });
  }
  return details;
}

export async function updateCommunity(slug, viewer, changes) {
  const { community: found, membership } = await findCommunityToManage(slug, viewer);
  checkNotArchived(found);
  let replacedIds;

  const community = await mongoose.connection.transaction(async () => {
    const current = await Community.findById(found._id);
    const becomesPublic = current.visibility === 'private' && changes.visibility === 'public';

    if (changes.visibility && changes.visibility !== current.visibility) {
      const visibility = changes.visibility === 'private' ? 'community' : 'public';
      await Post.updateMany({ communityId: current._id }, { visibility });
    }
    replacedIds = await swapPictures(current, changes, { uploaderId: viewer._id, communityId: current._id });
    current.set(changes);
    // Everyone can join a public community, so open requests are accepted
    if (becomesPublic) {
      const { modifiedCount } = await CommunityMember.updateMany(
        { communityId: current._id, status: 'pending' },
        { status: 'active' },
      );
      current.memberCount += modifiedCount;
    }
    return current.save();
  });

  await removeDeletingMedia({ _id: replacedIds });
  return toCommunity(community, membership);
}

export async function setArchived(slug, viewer, isArchived) {
  const { community, membership } = await findCommunityToManage(slug, viewer);
  community.status = isArchived ? 'archived' : 'active';
  await community.save();
  return toCommunity(community, membership);
}

// Deletes the community for good, with everything in it
export async function deleteCommunity(slug, viewer, confirmName) {
  const { community } = await findCommunityToManage(slug, viewer);
  if (confirmName.trim() !== community.name) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', {
      confirmName: 'This is not the name of the community',
    });
  }

  let usedMedia;
  await mongoose.connection.transaction(async () => {
    const postIds = await Post.distinct('_id', { communityId: community._id });
    const pictureIds = [community.avatarId, community.coverId].filter(Boolean);
    usedMedia = { $or: [{ postId: { $in: postIds } }, { _id: { $in: pictureIds } }] };

    await Media.updateMany(usedMedia, { status: 'deleting' });
    for (const Model of [Like, Bookmark, Comment]) {
      await Model.deleteMany({ postId: { $in: postIds } });
    }
    await Post.deleteMany({ communityId: community._id });
    await CommunityMember.deleteMany({ communityId: community._id });
    await Community.deleteOne({ _id: community._id });
  });
  await removeDeletingMedia(usedMedia);
}

// Adds the membership of the viewer to each community, with one query for all
async function toPreviews(communities, viewer) {
  const ids = communities.map((community) => community._id);
  const memberships = viewer ? await CommunityMember.find({ userId: viewer._id, communityId: ids }).lean() : [];
  const byCommunity = new Map(memberships.map((membership) => [String(membership.communityId), membership]));
  return communities.map((community) => toCommunityPreview(community, byCommunity.get(String(community._id))));
}

// Text from users must not work as a pattern: "c++" or ".*" are just letters here
function escapePattern(text) {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}

// The directory. Private communities are in it too, so people can ask to join.
export async function listCommunities(viewer, { q, category, sort, cursor, limit }) {
  const filter = { status: 'active' };
  if (category) {
    filter.category = category;
  }
  if (q) {
    // At the start of any word: "cam" finds "Film cameras", but not "Scam"
    const startsWord = { $regex: `(^|[^\\p{L}\\p{N}])${escapePattern(q)}`, $options: 'i' };
    filter.$or = [{ name: startsWord }, { description: startsWord }];
  }

  const sortBy = sort === 'members' ? 'memberCount' : undefined;
  const { items, nextCursor } = await findPage(Community, filter, { cursor, limit, sortBy });
  return { items: await toPreviews(items, viewer), nextCursor };
}

// Communities of one person, last joined first. Others see only the public ones:
// being in a private community is private.
export async function listUserCommunities(username, viewer, page) {
  const user = await findVisibleUser(username, viewer);
  const isOwn = Boolean(viewer?._id.equals(user._id));

  const memberships = await findPage(CommunityMember, { userId: user._id, status: 'active' }, page);
  const ids = memberships.items.map((membership) => membership.communityId);
  const visible = isOwn ? {} : { visibility: 'public', status: 'active' };
  const communities = await Community.find({ _id: ids, ...visible }).lean();

  const byId = new Map(communities.map((community) => [String(community._id), community]));
  const inOrder = ids.map((id) => byId.get(String(id))).filter(Boolean);
  return { items: await toPreviews(inOrder, viewer), nextCursor: memberships.nextCursor };
}
