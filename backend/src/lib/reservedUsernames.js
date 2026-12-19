// Names nobody can register, because they look official or would be confusing
const reservedUsernames = new Set([
  'about',
  'account',
  'admin',
  'administrator',
  'anonymous',
  'api',
  'creatorhub',
  'deleted',
  'deleted_user',
  'everyone',
  'help',
  'login',
  'logout',
  'mod',
  'moderator',
  'moderators',
  'null',
  'official',
  'owner',
  'register',
  'root',
  'security',
  'settings',
  'staff',
  'support',
  'system',
  'team',
  'undefined',
]);

export function isReservedUsername(username) {
  return reservedUsernames.has(username);
}
