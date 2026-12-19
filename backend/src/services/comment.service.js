import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { changePostCounts } from '../lib/hotScore.js';
import { findPage } from '../lib/page.js';
import { toUserPreview } from '../lib/userFields.js';
import { Comment } from '../models/Comment.js';
import { User } from '../models/User.js';
import { getHiddenUserIds, isBlockedBetween } from '../policies/blocks.js';
import { canModerate } from '../policies/communities.js';
import { createPostNotFoundError, findPostToAnswer, findPostWithComments } from './postVisibility.service.js';

function createNotFoundError() {
  return new AppError(404, 'NOT_FOUND', 'This comment is no longer there.');
}

function toComment(comment, author, viewer) {
  const common = {
    id: String(comment._id),
    parentId: comment.parentId && String(comment.parentId),
    replyCount: comment.replyCount,
    createdAt: comment.createdAt,
  };
  // Deleted, or the author is suspended. It stays only as a place for its replies.
  if (comment.status !== 'published' || !author) {
    return { ...common, isGone: true };
  }
  return {
    ...common,
    isGone: false,
    text: comment.text,
    author: toUserPreview(author),
    editedAt: comment.editedAt,
    isOwn: Boolean(viewer?._id.equals(comment.authorId)),
  };
}

async function toComments(comments, viewer) {
  const authors = await User.find({ _id: comments.map((comment) => comment.authorId), status: 'active' });
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  return comments
    .map((comment) => toComment(comment, authorsById.get(String(comment.authorId)), viewer))
    .filter((comment) => !comment.isGone || comment.replyCount > 0);
}

// Comments with the newest first. Replies are a conversation, so the oldest first.
export async function listComments(postId, viewer, { parentId, ...page }) {
  const { post, membership } = await findPostWithComments(postId, viewer);

  const filter = { postId: post._id, parentId: parentId ?? null };
  // Moderators see everything in their community, see visiblePostsFilter
  if (!canModerate(membership)) {
    filter.authorId = { $nin: await getHiddenUserIds(viewer) };
  }
  const { items, nextCursor } = await findPage(Comment, filter, { ...page, oldestFirst: Boolean(parentId) });
  return { items: await toComments(items, viewer), nextCursor };
}

export async function createComment(postId, author, { text, parentId }) {
  const { post } = await findPostToAnswer(postId, author);

  if (parentId) {
    const parent = await Comment.findById(parentId).lean();
    // For people who blocked each other, the comment looks like it isn't there
    if (!parent || (await isBlockedBetween(author._id, parent.authorId))) {
      throw createNotFoundError();
    }
  }

  const comment = await mongoose.connection.transaction(async () => {
    if (!(await changePostCounts(post._id, { comments: 1 }))) {
      throw createPostNotFoundError(); // deleted a moment ago
    }
    if (parentId) {
      // "parentId: null" allows answers only to the first level. If the comment is being
      // deleted at this moment, MongoDB lets only one of the two transactions win.
      const { matchedCount } = await Comment.updateOne(
        { _id: parentId, postId: post._id, parentId: null, status: 'published' },
        { $inc: { replyCount: 1 } },
      );
      if (matchedCount === 0) {
        throw createNotFoundError();
      }
    }
    return Comment.create({ postId: post._id, authorId: author._id, parentId: parentId ?? null, text });
  });
  return toComment(comment, author, author);
}

async function findPublishedComment(id) {
  const comment = mongoose.isObjectIdOrHexString(id) ? await Comment.findById(id) : null;
  if (comment?.status !== 'published') {
    throw createNotFoundError();
  }
  return comment;
}

// Someone else's comment: 403 if they can see it, 404 if they can't
async function checkIsOwn(comment, person) {
  if (comment.authorId.equals(person._id)) {
    return;
  }
  const canSee = await findPostWithComments(comment.postId, person).then(
    () => true,
    () => false,
  );
  throw canSee ? new AppError(403, 'FORBIDDEN', 'You can only change your own comments.') : createNotFoundError();
}

export async function updateComment(id, person, text) {
  const comment = await findPublishedComment(id);
  await checkIsOwn(comment, person);
  await findPostToAnswer(comment.postId, person); // still a member, not archived

  const updated = await Comment.findOneAndUpdate(
    { _id: comment._id, status: 'published' },
    { text, editedAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!updated) {
    throw createNotFoundError();
  }
  return toComment(updated, person, person);
}

// Always possible for the author, also when they can't see the post any more
export async function deleteComment(id, person) {
  await checkIsOwn(await findPublishedComment(id), person);

  await mongoose.connection.transaction(async () => {
    // Read it again inside the transaction: somebody may have answered just now
    const comment = await findPublishedComment(id);
    if (comment.replyCount > 0) {
      await Comment.updateOne({ _id: comment._id }, { status: 'deleted', text: '' });
    } else {
      await Comment.deleteOne({ _id: comment._id });
      if (comment.parentId) {
        await removeReplyFrom(comment.parentId);
      }
    }
    await changePostCounts(comment.postId, { comments: -1 });
  });
}

// When the last reply to a deleted comment goes, the empty comment goes too
async function removeReplyFrom(parentId) {
  const parent = await Comment.findOneAndUpdate(
    { _id: parentId },
    { $inc: { replyCount: -1 } },
    { returnDocument: 'after' },
  );
  if (parent?.status === 'deleted' && parent.replyCount === 0) {
    await Comment.deleteOne({ _id: parentId });
  }
}
