// Loads posts only if the viewer may see them. All code that shows posts goes
// through this file. In its own file, because media and posts both need it.
import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { findPage } from '../lib/page.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { isBlockedBetween } from '../policies/blocks.js';
import { canInteract, canReadComments, visiblePostsFilter } from '../policies/posts.js';

export function createPostNotFoundError() {
  return new AppError(404, 'NOT_FOUND', "This post isn't available.");
}

export async function createVisibleFilter(filter, viewer) {
  return { $and: [filter, await visiblePostsFilter(viewer)] };
}

// Posts of suspended or deleted people are not shown. Returns the posts that stay,
// and their authors, so nobody has to load them again.
async function keepActiveAuthors(posts) {
  const authors = await User.find({ _id: posts.map((post) => post.authorId), status: 'active' });
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  return { posts: posts.filter((post) => authorsById.has(String(post.authorId))), authorsById };
}

// The posts of "ids" that the viewer may see, in any order
export async function findVisiblePostsByIds(ids, viewer) {
  return keepActiveAuthors(await Post.find(await createVisibleFilter({ _id: ids }, viewer)).lean());
}

// Returns { post, authorsById }, or null
export async function findVisiblePost(id, viewer) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return null;
  }
  const { posts, authorsById } = await findVisiblePostsByIds([id], viewer);
  return posts.length === 1 ? { post: posts[0], authorsById } : null;
}

export async function canViewPostWithId(id, viewer) {
  return (await findVisiblePost(id, viewer)) !== null;
}

// One page of posts that match "filter" and that the viewer may see.
// sort: "popular" or "latest"
export async function findVisiblePosts(filter, viewer, { sort, ...page }) {
  const sortBy = sort === 'popular' ? 'hotScore' : undefined;
  const { items, nextCursor } = await findPage(Post, await createVisibleFilter(filter, viewer), { ...page, sortBy });
  return { ...(await keepActiveAuthors(items)), nextCursor };
}

// For reading comments. Returns { post, community, membership }.
export async function findPostWithComments(id, viewer) {
  const found = await findVisiblePost(id, viewer);
  if (!found) {
    throw createPostNotFoundError();
  }
  const { post } = found;
  const community = post.communityId && (await Community.findById(post.communityId));
  const membership =
    community && viewer ? await CommunityMember.findOne({ communityId: community._id, userId: viewer._id }) : null;

  if (!canReadComments(post, membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only members of the community can see the comments.');
  }
  return { post, community, membership };
}

// For liking and commenting
export async function findPostToAnswer(id, viewer) {
  const found = await findPostWithComments(id, viewer);
  if (found.community?.status === 'archived') {
    throw new AppError(409, 'CONFLICT', 'This community is archived.');
  }
  if (!canInteract(found.community, found.membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only members of the community can do this.');
  }
  // Moderators see posts of people who have blocked them, but can't answer them
  if (await isBlockedBetween(viewer._id, found.post.authorId)) {
    throw new AppError(403, 'FORBIDDEN', "You can't answer this person.");
  }
  return found;
}
