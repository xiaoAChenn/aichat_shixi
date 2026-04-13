"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = require("http");
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const app_1 = require("./app");
const Conversation_1 = require("./models/Conversation");
dotenv_1.default.config();
const PORT = Number(process.env.PORT ?? 4000);
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
    throw new Error("Missing environment variable: MONGODB_URI");
}
/**
 * MongoDB bootstrap and HTTP server startup.
 */
async function ensureConversationIndexes() {
    const collection = Conversation_1.Conversation.collection;
    const indexes = await collection.indexes();
    const legacyIndex = indexes.find((idx) => idx.name === "sessionId_1" &&
        idx.unique === true &&
        JSON.stringify(idx.key) === JSON.stringify({ sessionId: 1 }));
    if (legacyIndex) {
        await collection.dropIndex("sessionId_1");
    }
}
/**
 * MongoDB bootstrap and HTTP server startup.
 */
async function main() {
    await mongoose_1.default.connect(MONGODB_URI);
    await ensureConversationIndexes();
    const app = (0, app_1.createApp)();
    const server = (0, http_1.createServer)(app);
    server.listen(PORT, () => {
        // eslint-disable-next-line no-console
        console.log(`Backend listening on http://localhost:${PORT}`);
    });
}
main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
});
