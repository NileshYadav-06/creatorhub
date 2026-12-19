import mongoose from 'mongoose';

// followerId follows followingId
const followSchema = new mongoose.Schema(
  {
    followerId: { type: mongoose.ObjectId, ref: 'User', required: true },
    followingId: { type: mongoose.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Nobody can follow the same person twice
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
// For the two lists, newest first
followSchema.index({ followerId: 1, _id: -1 });
followSchema.index({ followingId: 1, _id: -1 });

export const Follow = mongoose.model('Follow', followSchema);
