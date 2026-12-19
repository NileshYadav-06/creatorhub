import { Post } from '../models/Post.js';

// The order of "popular":
//
//   log10(max(1, likes + 2 x comments)) + seconds of the creation time / 45000
//
// Ten times more engagement is worth the same as being 12.5 hours (45000 seconds)
// newer. Comments count double, because they take more effort. Only the creation
// time counts and never "now", so a score changes only with a like or a comment.
// It is saved with the post, and an index can sort by it.
const SECONDS_PER_POINT = 45_000;

// A new post has no likes yet, so only the time is left
export function getStartScore(createdAt) {
  return createdAt.getTime() / 1000 / SECONDS_PER_POINT;
}

// The same formula, calculated by MongoDB from the saved numbers
const scoreFromCounts = {
  $add: [
    { $log10: { $max: [1, { $add: ['$likeCount', { $multiply: [2, '$commentCount'] }] }] } },
    { $divide: [{ $toLong: '$createdAt' }, 1000 * SECONDS_PER_POINT] },
  ],
};

// Changes the numbers and the score of a post in one step, so they always fit
// together. Returns false if the post is no longer there.
export async function changePostCounts(postId, { likes = 0, comments = 0 }) {
  const { matchedCount } = await Post.updateOne(
    { _id: postId, status: 'published' },
    [
      {
        $set: {
          likeCount: { $add: [{ $ifNull: ['$likeCount', 0] }, likes] },
          commentCount: { $add: [{ $ifNull: ['$commentCount', 0] }, comments] },
        },
      },
      { $set: { hotScore: scoreFromCounts } },
    ],
    { updatePipeline: true },
  );
  return matchedCount === 1;
}

// Posts from before Phase 6 have no score, and would be missing in "popular".
// Runs at every start and does nothing when all posts have one.
export async function addMissingScores() {
  await Post.updateMany(
    { hotScore: { $exists: false } },
    [
      { $set: { likeCount: { $ifNull: ['$likeCount', 0] }, commentCount: { $ifNull: ['$commentCount', 0] } } },
      { $set: { hotScore: scoreFromCounts } },
    ],
    { updatePipeline: true },
  );
}
