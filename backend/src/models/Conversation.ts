import mongoose, { InferSchemaType } from "mongoose";

const ChatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date(), required: true },
  },
  { _id: false },
);

const ConversationSchema = new mongoose.Schema(
  {
    userId: { type: String, index: true, required: true },
    sessionId: { type: String, required: true },
    messages: { type: [ChatMessageSchema], default: [] },
    createdAt: { type: Date, default: () => new Date(), required: true },
    updatedAt: { type: Date, default: () => new Date(), required: true },
  },
  { versionKey: false },
);

ConversationSchema.index({ userId: 1, sessionId: 1 }, { unique: true });

ConversationSchema.pre("save", function (next) {
  // Keep updatedAt in sync.
  this.updatedAt = new Date();
  next();
});

export type ConversationDocument = InferSchemaType<typeof ConversationSchema>;

/**
 * MongoDB Conversation model.
 */
export const Conversation = mongoose.model<ConversationDocument>(
  "Conversation",
  ConversationSchema,
);

