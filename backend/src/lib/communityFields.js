// What people see of a community. Every field is listed on purpose, so a new
// private field never gets out by accident.

function toMembership(membership) {
  return membership ? { role: membership.role, status: membership.status } : null;
}

// For lists
export function toCommunityPreview(community, membership) {
  return {
    slug: community.slug,
    name: community.name,
    description: community.description,
    category: community.category,
    hue: community.hue,
    visibility: community.visibility,
    status: community.status,
    avatarId: community.avatarId,
    memberCount: community.memberCount,
    postCount: community.postCount ?? 0,
    membership: toMembership(membership),
  };
}

export function toCommunity(community, membership) {
  return {
    ...toCommunityPreview(community, membership),
    coverId: community.coverId,
    rules: community.rules,
    createdAt: community.createdAt,
  };
}
