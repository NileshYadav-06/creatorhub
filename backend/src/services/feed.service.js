// The feeds are built when somebody opens them ("fan-out on read"): one query for
// the posts of everyone this person follows. The alternative is to copy each new post
// into the feed of every follower. That is faster to read, but one post of someone
// with a million followers means a million writes. Not worth it at our size.
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Follow } from '../models/Follow.js';
import { toPostPage } from './postView.service.js';
import { findVisiblePosts } from './postVisibility.service.js';

async function getFollowedIds(viewer) {
  const follows = await Follow.find({ followerId: viewer._id }).lean();
  return follows.map((follow) => follow.followingId);
}

async function getJoinedIds(viewer) {
  const memberships = await CommunityMember.find({ userId: viewer._id, status: 'active' }).lean();
  return memberships.map((membership) => membership.communityId);
}

export function getArchivedCommunityIds() {
  return Community.distinct('_id', { status: 'archived' });
}

// What belongs in each feed. Who may see a post is checked separately, for all of
// them in the same way, by findVisiblePosts.
export const feedFilters = {
  // Own posts, posts of people they follow, and posts in communities they joined
  async home(viewer) {
    const [followedIds, joinedIds] = await Promise.all([getFollowedIds(viewer), getJoinedIds(viewer)]);
    return {
      $or: [{ authorId: { $in: [viewer._id, ...followedIds] } }, { communityId: { $in: joinedIds } }],
    };
  },

  async following(viewer) {
    return { authorId: { $in: await getFollowedIds(viewer) } };
  },

  // Everything public. Archived communities can be read, but not discovered.
  async explore() {
    const archivedIds = await getArchivedCommunityIds();
    return { visibility: 'public', status: 'published', communityId: { $nin: archivedIds } };
  },
};

export async function getFeed(name, viewer, page) {
  return toPostPage(await findVisiblePosts(await feedFilters[name](viewer), viewer, page), viewer);
}
