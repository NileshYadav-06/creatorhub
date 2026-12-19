import mongoose from 'mongoose';

// blockerId has blocked blockedId. The effect goes in both directions.
const blockSchema = new mongoose.Schema(
  {
    blockerId: { type: mongoose.ObjectId, ref: 'User', required: true },
    blockedId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

blockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });
blockSchema.index({ blockerId: 1, _id: -1 });

export const Block = mongoose.model('Block', blockSchema);
