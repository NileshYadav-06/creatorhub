import mongoose from 'mongoose';

// One person in one community. No record means "not a member".
const communityMemberSchema = new mongoose.Schema(
  {
    communityId: { type: mongoose.ObjectId, ref: 'Community', required: true },
    userId: { type: mongoose.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['member', 'moderator', 'owner'], default: 'member' },
    // "pending": asked to join a private community
    status: { type: String, enum: ['pending', 'active', 'banned'], required: true },
  },
  { timestamps: true },
);

communityMemberSchema.index({ communityId: 1, userId: 1 }, { unique: true });
// Members and requests of a community, and communities of a person
communityMemberSchema.index({ communityId: 1, status: 1, _id: -1 });
communityMemberSchema.index({ userId: 1, status: 1, _id: -1 });

export const CommunityMember = mongoose.model('CommunityMember', communityMemberSchema);
