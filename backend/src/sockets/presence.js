// Counts the open connections (tabs) of each user
const connections = new Map();

export function isOnline(userId) {
  return connections.has(String(userId));
}

// Returns true if the user was offline before
export function addConnection(userId) {
  const count = connections.get(userId) ?? 0;
  connections.set(userId, count + 1);
  return count === 0;
}

// Returns true if this was the last connection
export function removeConnection(userId) {
  const count = connections.get(userId) - 1;
  if (count > 0) {
    connections.set(userId, count);
    return false;
  }
  connections.delete(userId);
  return true;
}
