import { Block } from '../models/Block.js';

// A block works in both directions, no matter who started it
export async function isBlockedBetween(firstId, secondId) {
  const block = await Block.exists({
    $or: [
      { blockerId: firstId, blockedId: secondId },
      { blockerId: secondId, blockedId: firstId },
    ],
  });
  return block !== null;
}

// Everyone this viewer must not see, for filters like { userId: { $nin: ids } }.
// Visitors have no blocks.
export async function getHiddenUserIds(viewer) {
  if (!viewer) {
    return [];
  }
  const blocks = await Block.find({ $or: [{ blockerId: viewer._id }, { blockedId: viewer._id }] }).lean();
  return blocks.map((block) => (block.blockerId.equals(viewer._id) ? block.blockedId : block.blockerId));
}
