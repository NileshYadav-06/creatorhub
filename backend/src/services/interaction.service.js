import mongoose from 'mongoose';
import { createOnce } from '../lib/createOnce.js';
import { AppError } from '../lib/errors.js';
import { changePostCounts } from '../lib/hotScore.js';
import { findPage } from '../lib/page.js';
import { Bookmark } from '../models/Bookmark.js';
import { Like } from '../models/Like.js';
import { Post } from '../models/Post.js';
import { toPosts } from './postView.service.js';
import { createPostNotFoundError, findPostToAnswer, findVisiblePost, findVisiblePostsByIds } from './postVisibility.service.js';

async function getLikeState(postId, viewer) {
  const [post, like] = await Promise.all([
    Post.findById(postId).lean(),
    Like.exists({ userId: viewer._id, postId }),
  ]);
  return { isLiked: like !== null, likeCount: post?.likeCount ?? 0 };
}

export async function likePost(id, viewer) {
  const { post } = await findPostToAnswer(id, viewer);

  await createOnce(async () => {
    await Like.create({ userId: viewer._id, postId: post._id });
    if (!(await changePostCounts(post._id, { likes: 1 }))) {
      throw createPostNotFoundError(); // deleted a moment ago
    }
  });
  return getLikeState(post._id, viewer);
}

// Also possible when the community is archived: people may always take a like back
export async function unlikePost(id, viewer) {
  const found = await findVisiblePost(id, viewer);
  if (!found) {
    throw createPostNotFoundError();
  }

  await mongoose.connection.transaction(async () => {
    const { deletedCount } = await Like.deleteOne({ userId: viewer._id, postId: found.post._id });
    if (deletedCount === 1) {
      await changePostCounts(found.post._id, { likes: -1 });
    }
  });
  return getLikeState(found.post._id, viewer);
}

// Everything people can see can be saved
export async function bookmarkPost(id, viewer) {
  const found = await findVisiblePost(id, viewer);
  if (!found) {
    throw createPostNotFoundError();
  }
  await createOnce(() => Bookmark.create({ userId: viewer._id, postId: found.post._id }));
  return { isBookmarked: true };
}

// Without a check of the post, so people can also remove one they can't see any
// more. The answer is always the same, so it doesn't reveal anything.
export async function removeBookmark(id, viewer) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(404, 'NOT_FOUND', "This post isn't available.");
  }
  await Bookmark.deleteOne({ userId: viewer._id, postId: id });
  return { isBookmarked: false };
}

// Last saved first. Posts that were deleted or became private are left out.
export async function listBookmarks(viewer, page) {
  const { items, nextCursor } = await findPage(Bookmark, { userId: viewer._id }, page);
  const ids = items.map((bookmark) => bookmark.postId);
  const { posts, authorsById } = await findVisiblePostsByIds(ids, viewer);

  const postsById = new Map(posts.map((post) => [String(post._id), post]));
  const inOrder = ids.map((id) => postsById.get(String(id))).filter(Boolean);
  return { items: await toPosts(inOrder, authorsById, viewer), nextCursor };
}
