import { createServer } from "http";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { createApp } from "./app";
import { Conversation } from "./models/Conversation";

dotenv.config();

const PORT = Number(process.env.PORT ?? 4000);
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Missing environment variable: MONGODB_URI");
}

/**
 * MongoDB bootstrap and HTTP server startup.
 */
async function ensureConversationIndexes(): Promise<void> {
  const collection = Conversation.collection;
  const indexes = await collection.indexes();
  const legacyIndex = indexes.find(
    (idx) =>
      idx.name === "sessionId_1" &&
      idx.unique === true &&
      JSON.stringify(idx.key) === JSON.stringify({ sessionId: 1 }),
  );

  if (legacyIndex) {
    await collection.dropIndex("sessionId_1");
  }
}

/**
 * MongoDB bootstrap and HTTP server startup.
 */
async function main(): Promise<void> {
  await mongoose.connect(MONGODB_URI as string);
  await ensureConversationIndexes();

  const app = createApp();
  const server = createServer(app);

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

