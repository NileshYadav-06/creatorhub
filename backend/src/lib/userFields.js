// What others may see of a user. Every field is listed on purpose, so a new
// private field never gets out by accident.

// What people see about their own account
export function toOwnUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    bio: user.bio,
    website: user.website,
    avatarId: user.avatarId,
    coverId: user.coverId,
  };
}

// For lists, and later next to posts and comments
export function toUserPreview(user) {
  return { username: user.username, displayName: user.displayName, avatarId: user.avatarId };
}

export function toProfile(user) {
  return {
    ...toUserPreview(user),
    coverId: user.coverId,
    bio: user.bio,
    website: user.website,
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    joinedAt: user.createdAt,
  };
}
