// Permission checks for communities. "membership" is the record of the viewer, or null.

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
