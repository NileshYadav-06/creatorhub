import mongoose from 'mongoose';

const likeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.ObjectId, ref: 'User', required: true },
    postId: { type: mongoose.ObjectId, ref: 'Post', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Nobody can like the same post twice
likeSchema.index({ userId: 1, postId: 1 }, { unique: true });

export const Like = mongoose.model('Like', likeSchema);
