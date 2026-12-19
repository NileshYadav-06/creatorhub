import mongoose from 'mongoose';
import { toSearchWords } from '../lib/searchWords.js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    username: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    searchWords: { type: [String], select: false },
    // select: false means that queries leave it out unless they ask for it
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, default: '' },
    website: { type: String, default: '' },
    avatarId: { type: mongoose.ObjectId, ref: 'Media', default: null },
    coverId: { type: mongoose.ObjectId, ref: 'Media', default: null },
    // Saved here, so a profile doesn't have to count thousands of follows.
    // They change only together with a follow, in one transaction.
    followerCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    status: { type: String, enum: ['active', 'deactivated', 'suspended', 'deleted'], default: 'active' },
  },
  { timestamps: true },
);

userSchema.index({ searchWords: 1 });

userSchema.pre('save', function () {
  if (this.isModified('username') || this.isModified('displayName')) {
    this.searchWords = toSearchWords(this.username, this.displayName);
  }
});

export const User = mongoose.model('User', userSchema);
