import mongoose from 'mongoose';
import { Comment } from '../models/Comment.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Like } from '../models/Like.js';
import { toCommunityPreviews } from './community.service.js';
import { getArchivedCommunityIds } from './feed.service.js';
import { toPosts } from './postView.service.js';
import { findVisiblePostsByIds } from './postVisibility.service.js';

const HOURS = { day: 24, week: 7 * 24 };
const MAX_CANDIDATES = 500; // some of them may be private or deleted
const MAX_RESULTS = 20;

// MongoDB ids contain their creation time, so we can filter by _id
function createdWithin(window) {
  const seconds = Math.floor(Date.now() / 1000) - HOURS[window] * 60 * 60;
  return { _id: { $gte: mongoose.mongo.ObjectId.createFromTime(seconds) } };
}

// Counts records per post or community: [{ _id, count }], highest count first
function countBy(Model, field, filter) {
  return Model.aggregate([
    { $match: filter },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $sort: { count: -1, _id: -1 } },
    { $limit: MAX_CANDIDATES },
  ]);
}

// Score: recent likes + 2 x recent comments
async function getTrendingPosts(viewer, window) {
  const recent = createdWithin(window);
  const [likes, comments] = await Promise.all([
    countBy(Like, 'postId', recent),
    countBy(Comment, 'postId', { ...recent, status: 'published' }),
  ]);

  const scores = new Map();
  for (const { _id, count } of likes) {
    scores.set(String(_id), count);
  }
  for (const { _id, count } of comments) {
    scores.set(String(_id), (scores.get(String(_id)) ?? 0) + 2 * count);
  }

  const { posts, authorsById } = await findVisiblePostsByIds([...scores.keys()], viewer);
  const archivedIds = (await getArchivedCommunityIds()).map(String);
  const trending = posts
    .filter((post) => post.visibility === 'public' && !archivedIds.includes(String(post.communityId)))
    .sort((a, b) => scores.get(String(b._id)) - scores.get(String(a._id)) || b.createdAt - a.createdAt)
    .slice(0, MAX_RESULTS);
  return toPosts(trending, authorsById, viewer);
}

// Communities with the most new members
async function getTrendingCommunities(viewer, window) {
  const newMembers = await countBy(CommunityMember, 'communityId', {
    ...createdWithin(window),
    status: 'active',
    role: { $ne: 'owner' },
  });
  const ids = newMembers.map((item) => String(item._id));

  const communities = await Community.find({ _id: ids, visibility: 'public', status: 'active' }).lean();
  communities.sort((a, b) => ids.indexOf(String(a._id)) - ids.indexOf(String(b._id)));
  return toCommunityPreviews(communities.slice(0, MAX_RESULTS), viewer);
}

export async function getTrending(viewer, { type, window }) {
  const items = type === 'posts' ? await getTrendingPosts(viewer, window) : await getTrendingCommunities(viewer, window);
  return { items, nextCursor: null };
}
