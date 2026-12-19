// Loads posts only if the viewer may see them. All code that shows posts goes
// through this file. In its own file, because media and posts both need it.
import mongoose from 'mongoose';
import { findPage } from '../lib/page.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { visiblePostsFilter } from '../policies/posts.js';

// Posts of suspended or deleted people are not shown. Returns the posts that stay,
// and their authors, so nobody has to load them again.
async function keepActiveAuthors(posts) {
  const authors = await User.find({ _id: posts.map((post) => post.authorId), status: 'active' });
  const authorsById = new Map(authors.map((author) => [author.id, author]));
  return { posts: posts.filter((post) => authorsById.has(String(post.authorId))), authorsById };
}

// Returns { post, author }, or null
export async function findVisiblePost(id, viewer) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return null;
  }
  const post = await Post.findOne({ $and: [{ _id: id }, await visiblePostsFilter(viewer)] }).lean();
  if (!post) {
    return null;
  }
  const { posts, authorsById } = await keepActiveAuthors([post]);
  return posts.length === 1 ? { post, author: authorsById.get(String(post.authorId)) } : null;
}

export async function canViewPostWithId(id, viewer) {
  return (await findVisiblePost(id, viewer)) !== null;
}

// One page of posts that match "filter" and that the viewer may see
export async function findVisiblePosts(filter, viewer, page) {
  const { items, nextCursor } = await findPage(Post, { $and: [filter, await visiblePostsFilter(viewer)] }, page);
  return { ...(await keepActiveAuthors(items)), nextCursor };
}
