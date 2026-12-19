import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    // Only a hash of the secret in the cookie. Someone who reads
    // the database can't log in with it.
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: mongoose.ObjectId, ref: 'User', required: true, index: true },
    expiresAt: { type: Date, required: true },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// TTL index: MongoDB deletes a session by itself once expiresAt has passed.
// It only looks once a minute, so our queries still check the time.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model('Session', sessionSchema);
