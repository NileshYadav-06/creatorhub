import { findPage } from '../lib/page.js';
import { createSearchFilter } from '../lib/searchWords.js';
import { User } from '../models/User.js';
import { getHiddenUserIds } from '../policies/blocks.js';
import { listCommunities } from './community.service.js';
import { getArchivedCommunityIds } from './feed.service.js';
import { toPostPage } from './postView.service.js';
import { findVisiblePosts } from './postVisibility.service.js';
import { toPeople } from './user.service.js';

async function searchUsers(viewer, searchFilter, page) {
  const hiddenIds = await getHiddenUserIds(viewer);
  const filter = { ...searchFilter, status: 'active', _id: { $nin: hiddenIds } };
  const { items, nextCursor } = await findPage(User, filter, { ...page, sortBy: 'followerCount' });
  return { items: await toPeople(items, viewer), nextCursor };
}

async function searchPosts(viewer, searchFilter, page) {
  const filter = { ...searchFilter, communityId: { $nin: await getArchivedCommunityIds() } };
  return toPostPage(await findVisiblePosts(filter, viewer, page), viewer);
}

export async function search(viewer, { type, q, sort, cursor, limit }) {
  if (type === 'communities') {
    return listCommunities(viewer, { q, sort: 'members', cursor, limit });
  }

  const searchFilter = createSearchFilter(q);
  if (!searchFilter) {
    return { items: [], nextCursor: null };
  }
  if (type === 'users') {
    return searchUsers(viewer, searchFilter, { cursor, limit });
  }
  return searchPosts(viewer, searchFilter, { sort, cursor, limit });
}

export async function getSuggestions(viewer, q) {
  const [users, communities] = await Promise.all([
    search(viewer, { type: 'users', q, limit: 4 }),
    search(viewer, { type: 'communities', q, limit: 4 }),
  ]);
  return { users: users.items, communities: communities.items };
}
