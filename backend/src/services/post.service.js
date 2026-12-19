import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { toUserPreview } from '../lib/userFields.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Media } from '../models/Media.js';
import { Post } from '../models/Post.js';
import { canSeeInside } from '../policies/communities.js';
import { checkNotArchived, findCommunity } from './community.service.js';
import { attachToPost, removeDeletingMedia } from './media.service.js';
import { findVisiblePost, findVisiblePosts } from './postVisibility.service.js';
import { findVisibleUser } from './user.service.js';

function createNotFoundError() {
  return new AppError(404, 'NOT_FOUND', "This post isn't available.");
}

// What the browser gets. Every field is listed on purpose, so a new private
// field never gets out by accident.
function toPost(post, author, community, viewer) {
  return {
    id: String(post._id),
    type: post.type,
    text: post.text,
    tags: post.tags,
    media: post.media.map(({ _id, kind, altText, width, height }) => ({ id: String(_id), kind, altText, width, height })),
    author: toUserPreview(author),
    community: community && { slug: community.slug, name: community.name, hue: community.hue },
    visibility: post.visibility,
    createdAt: post.createdAt,
    editedAt: post.editedAt,
    isOwn: Boolean(viewer?._id.equals(post.authorId)),
  };
}

// Adds the communities, with one query for the whole page
async function toPostPage({ posts, authorsById, nextCursor }, viewer) {
  const ids = posts.map((post) => post.communityId).filter(Boolean);
  const communities = await Community.find({ _id: ids }).lean();
  const communitiesById = new Map(communities.map((community) => [String(community._id), community]));

  return {
    items: posts.map((post) =>
      toPost(post, authorsById.get(String(post.authorId)), communitiesById.get(String(post.communityId)) ?? null, viewer),
    ),
    nextCursor,
  };
}

export async function getPost(id, viewer) {
  const found = await findVisiblePost(id, viewer);
  if (!found) {
    throw createNotFoundError();
  }
  const { post, author } = found;
  const community = post.communityId && (await Community.findById(post.communityId).lean());
  return toPost(post, author, community, viewer);
}

export async function listUserPosts(username, viewer, page) {
  const user = await findVisibleUser(username, viewer);
  return toPostPage(await findVisiblePosts({ authorId: user._id }, viewer, page), viewer);
}

export async function listCommunityPosts(slug, viewer, page) {
  const { community, membership } = await findCommunity(slug, viewer);
  if (!canSeeInside(community, membership)) {
    throw new AppError(403, 'FORBIDDEN', 'Only members can see the posts of this community.');
  }
  return toPostPage(await findVisiblePosts({ communityId: community._id }, viewer, page), viewer);
}

// The community, if this person may write in it at this moment
async function findCommunityToWriteIn(filter, person) {
  const community = await Community.findOne(filter);
  if (!community) {
    throw new AppError(404, 'NOT_FOUND', "This community doesn't exist.");
  }
  checkNotArchived(community);
  if (!(await CommunityMember.exists({ communityId: community._id, userId: person._id, status: 'active' }))) {
    throw new AppError(403, 'FORBIDDEN', 'Only members can write in this community.');
  }
  return community;
}

function getPostType(files) {
  const videos = files.filter((file) => file.kind === 'video');
  if (videos.length > 0 && files.length > 1) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', {
      media: 'Use up to 4 pictures, or one video without pictures.',
    });
  }
  return files[0]?.kind ?? 'text';
}

function checkNotEmpty(type, text) {
  if (type === 'text' && text === '') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', { text: 'Write something, or add a picture or video.' });
  }
}

export async function createPost(author, { communitySlug, text, tags, media }) {
  const community = communitySlug ? await findCommunityToWriteIn({ slug: communitySlug.toLowerCase() }, author) : null;
  if (media.length === 0) {
    checkNotEmpty('text', text);
  }

  const post = await mongoose.connection.transaction(async () => {
    const postId = new mongoose.Types.ObjectId();
    const files = await attachToPost(
      media.map((item) => item.id),
      author._id,
      postId,
    );
    const type = getPostType(files);

    if (community) {
      // The condition checks that the owner has not archived the community or changed
      // who can see it since we loaded it. Otherwise a post could become public that
      // was written for members only.
      const { matchedCount } = await Community.updateOne(
        { _id: community._id, status: 'active', visibility: community.visibility },
        { $inc: { postCount: 1 } },
      );
      if (matchedCount === 0) {
        throw new AppError(409, 'CONFLICT', 'This community has just changed. Load the page again.');
      }
    }

    return Post.create({
      _id: postId,
      authorId: author._id,
      communityId: community?._id ?? null,
      type,
      text,
      tags,
      media: media.map(({ id, altText, width, height }, index) => ({
        _id: id,
        kind: files[index].kind,
        altText,
        width,
        height,
      })),
      visibility: community?.visibility === 'private' ? 'community' : 'public',
    });
  });
  return toPost(post, author, community, author);
}

// Someone else's post: 403 if they can see it, 404 if they can't
async function findOwnPost(id, person) {
  const found = await findVisiblePost(id, person);
  if (!found) {
    throw createNotFoundError();
  }
  if (!person._id.equals(found.post.authorId)) {
    throw new AppError(403, 'FORBIDDEN', 'You can only change your own posts.');
  }
  return found.post;
}

export async function updatePost(id, person, changes) {
  const post = await findOwnPost(id, person);
  if (post.communityId) {
    await findCommunityToWriteIn({ _id: post.communityId }, person);
  }

  const values = { editedAt: new Date() };
  if (changes.text !== undefined) {
    checkNotEmpty(post.type, changes.text);
    values.text = changes.text;
  }
  if (changes.tags !== undefined) {
    values.tags = changes.tags;
  }
  if (changes.media !== undefined) {
    const altTexts = new Map(changes.media.map((item) => [item.id, item.altText]));
    values.media = post.media.map((item) => ({ ...item, altText: altTexts.get(String(item._id)) ?? item.altText }));
  }

  // The condition makes sure that a post which was deleted a moment ago stays deleted
  const { matchedCount } = await Post.updateOne({ _id: post._id, status: 'published' }, values);
  if (matchedCount === 0) {
    throw createNotFoundError();
  }
  return getPost(id, person);
}

// Always possible for the author, also after leaving the community
export async function deletePost(id, person) {
  const post = await findOwnPost(id, person);
  const mediaIds = post.media.map((item) => item._id);

  await mongoose.connection.transaction(async () => {
    // Only the first of two clicks matches, so the number goes down only once
    const { matchedCount } = await Post.updateOne(
      { _id: post._id, status: 'published' },
      { status: 'deleted', text: '', tags: [], media: [] },
    );
    if (matchedCount === 0) {
      throw createNotFoundError();
    }
    await Media.updateMany({ _id: mediaIds }, { status: 'deleting' });
    if (post.communityId) {
      await Community.updateOne({ _id: post.communityId }, { $inc: { postCount: -1 } });
    }
  });
  await removeDeletingMedia({ _id: mediaIds });
}
