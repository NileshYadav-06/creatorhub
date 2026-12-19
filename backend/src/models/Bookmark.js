import mongoose from 'mongoose';

// A saved post. Only the person who saved it ever sees this.
const bookmarkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.ObjectId, ref: 'User', required: true },
    postId: { type: mongoose.ObjectId, ref: 'Post', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

bookmarkSchema.index({ userId: 1, postId: 1 }, { unique: true });
// For the list, last saved first
bookmarkSchema.index({ userId: 1, _id: -1 });

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema);
