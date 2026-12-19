import mongoose from 'mongoose';

// A comment on a post, or a reply to a comment. There is only one level of
// replies: a deeper tree is hard to read, above all on phones.
const commentSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.ObjectId, ref: 'Post', required: true },
    authorId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
    parentId: { type: mongoose.ObjectId, ref: 'Comment', default: null },
    text: { type: String, default: '' },
    replyCount: { type: Number, default: 0, min: 0 },
    // "deleted": the text is gone, but the replies keep their place.
    // "removed": by a moderator (Phase 10).
    status: { type: String, enum: ['published', 'removed', 'deleted'], default: 'published' },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

commentSchema.index({ postId: 1, parentId: 1, _id: -1 });

export const Comment = mongoose.model('Comment', commentSchema);
