import mongoose from 'mongoose';

// Describes one uploaded file. The file itself is in the storage folder.
const mediaSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, enum: ['avatar', 'cover', 'post'], required: true },
    kind: { type: String, enum: ['image', 'video'], default: 'image' },
    // Where the file is used. Without both it is the picture of a profile.
    communityId: { type: mongoose.ObjectId, ref: 'Community', default: null },
    postId: { type: mongoose.ObjectId, ref: 'Post', default: null, index: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, required: true, unique: true },
    // "temporary": uploaded, but not used anywhere (yet). Only the owner can see it.
    // "deleting": nobody can see or use it any more, and its file will be removed.
    status: { type: String, enum: ['temporary', 'attached', 'deleting'], default: 'temporary' },
  },
  { timestamps: true },
);

// For the cleanup in jobs/mediaCleanup.js
mediaSchema.index({ status: 1, updatedAt: 1 });

export const Media = mongoose.model('Media', mediaSchema);
