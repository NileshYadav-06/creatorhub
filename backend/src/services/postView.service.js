// Turns posts from the database into what the browser gets
import { toUserPreview } from '../lib/userFields.js';
import { Bookmark } from '../models/Bookmark.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Like } from '../models/Like.js';
import { canInteract } from '../policies/posts.js';

function indexBy(items, field) {
  return new Map(items.map((item) => [String(item[field]), item]));
}

// "posts" and "authorsById" come from postVisibility.service.js, which has checked
// that the viewer may see them. Everything else is loaded with one query for the
// whole page, not with one for each post.
export async function toPosts(posts, authorsById, viewer) {
  const postIds = posts.map((post) => post._id);
  const communityIds = posts.map((post) => post.communityId).filter(Boolean);
  const ofViewer = (Model, filter) => (viewer ? Model.find({ userId: viewer._id, ...filter }).lean() : []);

  const [communities, memberships, likes, bookmarks] = await Promise.all([
    Community.find({ _id: communityIds }).lean(),
    ofViewer(CommunityMember, { communityId: communityIds }),
    ofViewer(Like, { postId: postIds }),
    ofViewer(Bookmark, { postId: postIds }),
  ]);
  const communitiesById = indexBy(communities, '_id');
  const membershipsByCommunity = indexBy(memberships, 'communityId');
  const likesByPost = indexBy(likes, 'postId');
  const bookmarksByPost = indexBy(bookmarks, 'postId');

  // Every field is listed on purpose, so a new private field never gets out by accident
  return posts.map((post) => {
    const id = String(post._id);
    const community = communitiesById.get(String(post.communityId));
    const membership = membershipsByCommunity.get(String(post.communityId));
    return {
      id,
      type: post.type,
      text: post.text,
      tags: post.tags,
      media: post.media.map(({ _id, kind, altText, width, height }) => ({
        id: String(_id),
        kind,
        altText,
        width,
        height,
      })),
      author: toUserPreview(authorsById.get(String(post.authorId))),
      community: community ? { slug: community.slug, name: community.name, hue: community.hue } : null,
      visibility: post.visibility,
      createdAt: post.createdAt,
      editedAt: post.editedAt,
      likeCount: post.likeCount ?? 0,
      commentCount: post.commentCount ?? 0,
      isOwn: Boolean(viewer?._id.equals(post.authorId)),
      isLiked: likesByPost.has(id),
      isBookmarked: bookmarksByPost.has(id),
      canInteract: canInteract(community, membership),
    };
  });
}

export async function toPostPage({ posts, authorsById, nextCursor }, viewer) {
  return { items: await toPosts(posts, authorsById, viewer), nextCursor };
}
