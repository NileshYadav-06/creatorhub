import mongoose from 'mongoose';
import { toSearchWords } from '../lib/searchWords.js';
import { categories, hues } from '../lib/communityOptions.js';

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    searchWords: { type: [String], select: false },
    category: { type: String, enum: categories, required: true },
    hue: { type: String, enum: hues, required: true },
    visibility: { type: String, enum: ['public', 'private'], required: true },
    // At most 15 short texts that are always read together with the community,
    // so they can be inside the document
    rules: { type: [String], default: [] },
    ownerId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
    avatarId: { type: mongoose.ObjectId, ref: 'Media', default: null },
    coverId: { type: mongoose.ObjectId, ref: 'Media', default: null },
    // Changes only together with a membership, in one transaction
    memberCount: { type: Number, default: 0, min: 0 },
    postCount: { type: Number, default: 0, min: 0 },
    // "archived": read-only and not in the directory
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
  },
  { timestamps: true },
);

// For the directory: largest first, and newest first
communitySchema.index({ status: 1, memberCount: -1, _id: -1 });
communitySchema.index({ status: 1, _id: -1 });

communitySchema.index({ searchWords: 1 });

communitySchema.pre('save', function () {
  if (this.isModified('name') || this.isModified('description')) {
    this.searchWords = toSearchWords(this.name, this.description);
  }
});

export const Community = mongoose.model('Community', communitySchema);
