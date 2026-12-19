import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.ObjectId, ref: 'Conversation', required: true },
    senderId: { type: mongoose.ObjectId, ref: 'User', required: true },
    // Created by the browser, so a message that is sent twice is saved only once
    clientMessageId: { type: String, required: true },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ conversationId: 1, senderId: 1, clientMessageId: 1 }, { unique: true });
messageSchema.index({ conversationId: 1, _id: -1 });

export const Message = mongoose.model('Message', messageSchema);
