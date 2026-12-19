import mongoose from 'mongoose';

// The files of a post, at most 4. They are always shown together with the post, so
// what the page needs is right here. _id is the id of the Media record.
const postMediaSchema = new mongoose.Schema({
  kind: { type: String, enum: ['image', 'video'], required: true },
  altText: { type: String, default: '' },
  // The page reserves the right space with these, before the file has arrived
  width: { type: Number, required: true },
  height: { type: Number, required: true },
});

const postSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.ObjectId, ref: 'User', required: true },
    // null: published on the author's own profile
    communityId: { type: mongoose.ObjectId, ref: 'Community', default: null },
    type: { type: String, enum: ['text', 'image', 'video'], required: true },
    text: { type: String, default: '' },
    tags: { type: [String], default: [] },
    searchWords: { type: [String], select: false },
    media: { type: [postMediaSchema], default: [] },
    // "community": only for members. Copied from the community, and changed
    // together with it, so a feed can find public posts with one index.
    visibility: { type: String, enum: ['public', 'community'], required: true },
    // "removed": hidden by a moderator (Phase 10). "deleted": by the author. Then only
    // this empty record stays, for the comments and reports that belong to it.
    status: { type: String, enum: ['published', 'removed', 'deleted'], default: 'published' },
    // These three change together with a like or a comment, see lib/hotScore.js
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    hotScore: { type: Number, required: true },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Newest first, in a community and on a profile
postSchema.index({ communityId: 1, status: 1, _id: -1 });
postSchema.index({ authorId: 1, status: 1, _id: -1 });
// The same places, sorted by "popular"
postSchema.index({ communityId: 1, status: 1, hotScore: -1, _id: -1 });
postSchema.index({ authorId: 1, status: 1, hotScore: -1, _id: -1 });
// For people who follow very many others: then it is faster to walk through all posts
// in the right order than to collect those of each person. "Latest" does that with
// the index of _id. Measured with 50,000 posts: 362 ms without this one.
postSchema.index({ status: 1, hotScore: -1, _id: -1 });
// For "explore": all public posts
postSchema.index({ visibility: 1, status: 1, _id: -1 });
postSchema.index({ visibility: 1, status: 1, hotScore: -1, _id: -1 });

postSchema.index({ searchWords: 1, _id: -1 });

export const Post = mongoose.model('Post', postSchema);
