import express from "express";
import cors from "cors";
import morgan from "morgan";
import bcrypt from "bcryptjs";
import { Conversation } from "./models/Conversation";
import { User } from "./models/User";
import { openaiChatCompletion } from "./services/openai";
import { signAccessToken } from "./services/jwt";
import { requireAdmin, requireAuth, type AuthedRequest } from "./middleware/auth";
import { v4 as uuidv4 } from "uuid";

type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
  createdAt: string; // ISO string for transport
};

export type ChatRequestBody = {
  sessionId?: string;
  message: string;
};

export type ChatResponseBody = {
  sessionId: string;
  messages: ChatMessage[];
};

/**
 * Create Express application.
 */
export function createApp() {
  const app = express();
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  /**
   * 管理员仅以环境变量 ADMIN_EMAILS 中的邮箱为准（与数据库角色对齐）。
   */
  function roleForEmail(email: string): "admin" | "user" {
    return adminEmails.includes(email.trim().toLowerCase()) ? "admin" : "user";
  }

  const corsOrigin = process.env.CORS_ORIGIN ?? "*";
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  /**
   * Register user.
   */
  app.post("/api/auth/register", async (req, res) => {
    try {
      const username = String(req.body?.username ?? "").trim();
      const email = String(req.body?.email ?? "").trim().toLowerCase();
      const password = String(req.body?.password ?? "");

      if (!username || !email || !password) {
        return res.status(400).json({ error: "username, email and password are required" });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: "password must be at least 6 characters" });
      }

      const existed = await User.findOne({
        $or: [{ username }, { email }],
      });
      if (existed) return res.status(409).json({ error: "user already exists" });

      const passwordHash = await bcrypt.hash(password, 10);
      const role = roleForEmail(email);
      const user = await User.create({ username, email, passwordHash, role });
      const token = signAccessToken({
        userId: String(user._id),
        username: user.username,
        role: user.role,
      });

      return res.status(201).json({
        token,
        user: { id: String(user._id), username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Register failed";
      return res.status(500).json({ error: message });
    }
  });

  /**
   * Login user and return JWT.
   */
  app.post("/api/auth/login", async (req, res) => {
    try {
      const account = String(req.body?.account ?? "").trim();
      const password = String(req.body?.password ?? "");
      if (!account || !password) {
        return res.status(400).json({ error: "account and password are required" });
      }

      const user = await User.findOne({
        $or: [{ username: account }, { email: account.toLowerCase() }],
      });
      if (!user) return res.status(401).json({ error: "invalid credentials" });

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(401).json({ error: "invalid credentials" });

      const desiredRole = roleForEmail(user.email);
      if (user.role !== desiredRole) {
        user.role = desiredRole;
        await user.save();
      }

      const token = signAccessToken({
        userId: String(user._id),
        username: user.username,
        role: user.role,
      });

      return res.json({
        token,
        user: { id: String(user._id), username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      return res.status(500).json({ error: message });
    }
  });

  /**
   * Optional logout endpoint for client-side token strategy.
   */
  app.post("/api/auth/logout", (_req, res) => {
    return res.json({ ok: true });
  });

  /**
   * 当前登录用户资料；按 ADMIN_EMAILS 同步角色，必要时下发新 JWT（供前端刷新本地 token）。
   */
  app.get("/api/auth/me", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.authUser?.userId;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const user = await User.findById(userId);
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      const desiredRole = roleForEmail(user.email);
      if (user.role !== desiredRole) {
        user.role = desiredRole;
        await user.save();
      }

      const jwtRole = req.authUser?.role;
      const needNewToken = jwtRole === undefined || jwtRole !== user.role;

      const body: {
        user: {
          id: string;
          username: string;
          email: string;
          role: "user" | "admin";
        };
        token?: string;
      } = {
        user: {
          id: String(user._id),
          username: user.username,
          email: user.email,
          role: user.role,
        },
      };
      if (needNewToken) {
        body.token = signAccessToken({
          userId: String(user._id),
          username: user.username,
          role: user.role,
        });
      }
      return res.json(body);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Me failed";
      return res.status(500).json({ error: message });
    }
  });

  /**
   * Admin-only users list.
   */
  app.get("/api/admin/users", requireAuth, requireAdmin, async (_req, res) => {
    const rows = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
    return res.json({
      users: rows.map((u) => ({
        id: String(u._id),
        username: u.username,
        email: u.email,
        role: u.role,
        createdAt: (u.createdAt ?? new Date(0)).toISOString(),
        updatedAt: (u.updatedAt ?? new Date(0)).toISOString(),
      })),
    });
  });

  /**
   * Fetch conversation history by `sessionId` and user.
   */
  app.get("/api/conversations/:sessionId", requireAuth, async (req: AuthedRequest, res) => {
    const { sessionId } = req.params;
    const userId = req.authUser?.userId;
    const convo = await Conversation.findOne({ sessionId, userId }).lean();
    if (!convo) {
      return res.json({ sessionId, messages: [] });
    }
    return res.json({
      sessionId,
      messages: (convo.messages ?? []).map((m) => ({
        role: m.role,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  });

  /**
   * Delete a conversation by sessionId for current user.
   */
  app.delete("/api/conversations/:sessionId", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { sessionId } = req.params;
      const userId = req.authUser?.userId;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      await Conversation.deleteOne({ userId, sessionId });
      return res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Delete failed";
      return res.status(500).json({ error: message });
    }
  });

  /**
   * Clear all conversations for current user.
   */
  app.delete("/api/conversations", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.authUser?.userId;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const result = await Conversation.deleteMany({ userId });
      return res.json({ ok: true, deletedCount: result.deletedCount ?? 0 });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Clear failed";
      return res.status(500).json({ error: message });
    }
  });

  /**
   * Chat endpoint: stores user+assistant messages and returns updated history.
   */
  app.post("/api/chat", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.authUser?.userId;
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      const body = req.body as ChatRequestBody;
      const userMessage = (body?.message ?? "").trim();

      if (!userMessage) {
        return res.status(400).json({ error: "message is required" });
      }

      const sessionId = (body?.sessionId ?? uuidv4()).trim();

      const convo = await Conversation.findOne({ sessionId, userId });
      if (!convo) {
        await Conversation.create({ userId, sessionId, messages: [] });
      }

      const updatedConvo = await Conversation.findOne({ sessionId, userId });
      if (!updatedConvo) {
        return res.status(500).json({ error: "Failed to load conversation" });
      }

      const newUserEntry = {
        role: "user" as const,
        content: userMessage,
        createdAt: new Date(),
      };

      const { modelMessages } = openaiChatCompletion.buildModelMessages({
        systemPrompt: process.env.OPENAI_SYSTEM_PROMPT,
        history: updatedConvo.messages ?? [],
        newUserMessage: newUserEntry.content,
        maxHistoryMessages: 20,
      });

      // Only persist after OpenAI succeeds.
      const assistantText = await openaiChatCompletion.generate({
        modelMessages,
      });

      updatedConvo.messages.push(newUserEntry);
      updatedConvo.messages.push({
        role: "assistant",
        content: assistantText,
        createdAt: new Date(),
      });

      await updatedConvo.save();

      const response: ChatResponseBody = {
        sessionId,
        messages: updatedConvo.messages.map((m) => ({
          role: m.role,
          content: m.content,
          createdAt: m.createdAt.toISOString(),
        })),
      };

      return res.json(response);
    } catch (err) {
      const message = err instanceof Error ? err.message : "OpenAI request failed";
      return res.status(502).json({ error: message });
    }
  });

  // 404 fallback
  app.use((_req, res) => res.status(404).json({ error: "Not Found" }));

  return app;
}

