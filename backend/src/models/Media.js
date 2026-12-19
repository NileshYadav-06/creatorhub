import mongoose from 'mongoose';

// Describes one uploaded file. The file itself is in the storage folder.
const mediaSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
    // Set when it is the picture of a community and not of a profile
    communityId: { type: mongoose.ObjectId, ref: 'Community', default: null },
    purpose: { type: String, enum: ['avatar', 'cover'], required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, required: true, unique: true },
    // "temporary": uploaded, but not used anywhere (yet). Only the owner can see it.
    status: { type: String, enum: ['temporary', 'attached'], default: 'temporary' },
  },
  { timestamps: true },
);

// For the cleanup of files that nobody used (Phase 5)
mediaSchema.index({ status: 1, updatedAt: 1 });

export const Media = mongoose.model('Media', mediaSchema);
