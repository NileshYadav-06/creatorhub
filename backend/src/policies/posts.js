import { CommunityMember } from '../models/CommunityMember.js';
import { getHiddenUserIds } from './blocks.js';

// The one rule for "who may see a post", as a filter for MongoDB. Lists, single
// posts and the files of a post all use it. Two versions of the rule, one for
// lists and one for single posts, could slowly become different.
//
// What it can't check is the author: posts of a suspended person are left out when
// the authors are loaded, see post.service.js. Use the functions there.
export async function visiblePostsFilter(viewer) {
  if (!viewer) {
    return { status: 'published', visibility: 'public' };
  }

  const memberships = await CommunityMember.find({ userId: viewer._id, status: { $in: ['active', 'banned'] } }).lean();
  const idsOf = (matches) => memberships.filter(matches).map((membership) => membership.communityId);
  const joinedIds = idsOf(({ status }) => status === 'active');
  const bannedIds = idsOf(({ status }) => status === 'banned');
  const moderatedIds = idsOf(({ status, role }) => status === 'active' && role !== 'member');
  const hiddenUserIds = await getHiddenUserIds(viewer);

  return {
    status: 'published',
    $and: [
      {
        $or: [
          // Always your own, also after leaving a private community
          { authorId: viewer._id },
          { communityId: { $in: joinedIds } },
          { visibility: 'public', communityId: { $nin: bannedIds } },
        ],
      },
      {
        // Moderators see everything in their community. Otherwise people could
        // hide from them by blocking them.
        $or: [{ authorId: { $nin: hiddenUserIds } }, { communityId: { $in: moderatedIds } }],
      },
    ],
  };
}
