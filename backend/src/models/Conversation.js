import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.ObjectId, ref: 'User', required: true },
    lastReadMessageId: { type: mongoose.ObjectId, default: null },
    unreadCount: { type: Number, default: 0 },
  },
  { _id: false },
);

const conversationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['direct'], default: 'direct' },
    // Both user ids sorted and joined, so two people have only one direct chat
    directKey: { type: String, unique: true },
    participants: { type: [participantSchema], required: true },
    lastMessageId: { type: mongoose.ObjectId, ref: 'Message', default: null },
  },
  { timestamps: true },
);

conversationSchema.index({ 'participants.userId': 1, lastMessageId: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
