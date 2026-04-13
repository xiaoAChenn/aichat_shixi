"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Conversation = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const ChatMessageSchema = new mongoose_1.default.Schema({
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date(), required: true },
}, { _id: false });
const ConversationSchema = new mongoose_1.default.Schema({
    userId: { type: String, index: true, required: true },
    sessionId: { type: String, required: true },
    messages: { type: [ChatMessageSchema], default: [] },
    createdAt: { type: Date, default: () => new Date(), required: true },
    updatedAt: { type: Date, default: () => new Date(), required: true },
}, { versionKey: false });
ConversationSchema.index({ userId: 1, sessionId: 1 }, { unique: true });
ConversationSchema.pre("save", function (next) {
    // Keep updatedAt in sync.
    this.updatedAt = new Date();
    next();
});
/**
 * MongoDB Conversation model.
 */
exports.Conversation = mongoose_1.default.model("Conversation", ConversationSchema);
