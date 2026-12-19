// Who may do what in a community. "membership" is the CommunityMember record
// of the viewer, or null. All other code asks these functions, so the rules
// exist only once. ARCHITECTURE.md §7 has the same rules as a table.

function isActive(membership) {
  return membership?.status === 'active';
}

// Posts, members and everything else inside. Name, description, rules and the
// number of members are visible to all, so people can decide to join.
export function canSeeInside(community, membership) {
  if (membership?.status === 'banned') {
    return false;
  }
  return community.visibility === 'public' || isActive(membership);
}

// Handle requests, and later remove content and ban members
export function canModerate(membership) {
  return isActive(membership) && ['moderator', 'owner'].includes(membership.role);
}

// Change settings, choose moderators, archive and delete
export function canManage(membership) {
  return isActive(membership) && membership.role === 'owner';
}
