"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const Conversation_1 = require("./models/Conversation");
const User_1 = require("./models/User");
const openai_1 = require("./services/openai");
const jwt_1 = require("./services/jwt");
const auth_1 = require("./middleware/auth");
const uuid_1 = require("uuid");
/**
 * Create Express application.
 */
function createApp() {
    const app = (0, express_1.default)();
    const adminEmails = (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    /**
     * 管理员仅以环境变量 ADMIN_EMAILS 中的邮箱为准（与数据库角色对齐）。
     */
    function roleForEmail(email) {
        return adminEmails.includes(email.trim().toLowerCase()) ? "admin" : "user";
    }
    const corsOrigin = process.env.CORS_ORIGIN ?? "*";
    app.use((0, cors_1.default)({ origin: corsOrigin }));
    app.use(express_1.default.json({ limit: "1mb" }));
    app.use((0, morgan_1.default)("dev"));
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
            const existed = await User_1.User.findOne({
                $or: [{ username }, { email }],
            });
            if (existed)
                return res.status(409).json({ error: "user already exists" });
            const passwordHash = await bcryptjs_1.default.hash(password, 10);
            const role = roleForEmail(email);
            const user = await User_1.User.create({ username, email, passwordHash, role });
            const token = (0, jwt_1.signAccessToken)({
                userId: String(user._id),
                username: user.username,
                role: user.role,
            });
            return res.status(201).json({
                token,
                user: { id: String(user._id), username: user.username, email: user.email, role: user.role },
            });
        }
        catch (err) {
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
            const user = await User_1.User.findOne({
                $or: [{ username: account }, { email: account.toLowerCase() }],
            });
            if (!user)
                return res.status(401).json({ error: "invalid credentials" });
            const ok = await bcryptjs_1.default.compare(password, user.passwordHash);
            if (!ok)
                return res.status(401).json({ error: "invalid credentials" });
            const desiredRole = roleForEmail(user.email);
            if (user.role !== desiredRole) {
                user.role = desiredRole;
                await user.save();
            }
            const token = (0, jwt_1.signAccessToken)({
                userId: String(user._id),
                username: user.username,
                role: user.role,
            });
            return res.json({
                token,
                user: { id: String(user._id), username: user.username, email: user.email, role: user.role },
            });
        }
        catch (err) {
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
    app.get("/api/auth/me", auth_1.requireAuth, async (req, res) => {
        try {
            const userId = req.authUser?.userId;
            if (!userId)
                return res.status(401).json({ error: "Unauthorized" });
            const user = await User_1.User.findById(userId);
            if (!user)
                return res.status(401).json({ error: "Unauthorized" });
            const desiredRole = roleForEmail(user.email);
            if (user.role !== desiredRole) {
                user.role = desiredRole;
                await user.save();
            }
            const jwtRole = req.authUser?.role;
            const needNewToken = jwtRole === undefined || jwtRole !== user.role;
            const body = {
                user: {
                    id: String(user._id),
                    username: user.username,
                    email: user.email,
                    role: user.role,
                },
            };
            if (needNewToken) {
                body.token = (0, jwt_1.signAccessToken)({
                    userId: String(user._id),
                    username: user.username,
                    role: user.role,
                });
            }
            return res.json(body);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Me failed";
            return res.status(500).json({ error: message });
        }
    });
    /**
     * Admin-only users list.
     */
    app.get("/api/admin/users", auth_1.requireAuth, auth_1.requireAdmin, async (_req, res) => {
        const rows = await User_1.User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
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
    app.get("/api/conversations/:sessionId", auth_1.requireAuth, async (req, res) => {
        const { sessionId } = req.params;
        const userId = req.authUser?.userId;
        const convo = await Conversation_1.Conversation.findOne({ sessionId, userId }).lean();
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
    app.delete("/api/conversations/:sessionId", auth_1.requireAuth, async (req, res) => {
        try {
            const { sessionId } = req.params;
            const userId = req.authUser?.userId;
            if (!userId)
                return res.status(401).json({ error: "Unauthorized" });
            await Conversation_1.Conversation.deleteOne({ userId, sessionId });
            return res.json({ ok: true });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Delete failed";
            return res.status(500).json({ error: message });
        }
    });
    /**
     * Clear all conversations for current user.
     */
    app.delete("/api/conversations", auth_1.requireAuth, async (req, res) => {
        try {
            const userId = req.authUser?.userId;
            if (!userId)
                return res.status(401).json({ error: "Unauthorized" });
            const result = await Conversation_1.Conversation.deleteMany({ userId });
            return res.json({ ok: true, deletedCount: result.deletedCount ?? 0 });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Clear failed";
            return res.status(500).json({ error: message });
        }
    });
    /**
     * Chat endpoint: stores user+assistant messages and returns updated history.
     */
    app.post("/api/chat", auth_1.requireAuth, async (req, res) => {
        try {
            const userId = req.authUser?.userId;
            if (!userId)
                return res.status(401).json({ error: "Unauthorized" });
            const body = req.body;
            const userMessage = (body?.message ?? "").trim();
            if (!userMessage) {
                return res.status(400).json({ error: "message is required" });
            }
            const sessionId = (body?.sessionId ?? (0, uuid_1.v4)()).trim();
            const convo = await Conversation_1.Conversation.findOne({ sessionId, userId });
            if (!convo) {
                await Conversation_1.Conversation.create({ userId, sessionId, messages: [] });
            }
            const updatedConvo = await Conversation_1.Conversation.findOne({ sessionId, userId });
            if (!updatedConvo) {
                return res.status(500).json({ error: "Failed to load conversation" });
            }
            const newUserEntry = {
                role: "user",
                content: userMessage,
                createdAt: new Date(),
            };
            const { modelMessages } = openai_1.openaiChatCompletion.buildModelMessages({
                systemPrompt: process.env.OPENAI_SYSTEM_PROMPT,
                history: updatedConvo.messages ?? [],
                newUserMessage: newUserEntry.content,
                maxHistoryMessages: 20,
            });
            // Only persist after OpenAI succeeds.
            const assistantText = await openai_1.openaiChatCompletion.generate({
                modelMessages,
            });
            updatedConvo.messages.push(newUserEntry);
            updatedConvo.messages.push({
                role: "assistant",
                content: assistantText,
                createdAt: new Date(),
            });
            await updatedConvo.save();
            const response = {
                sessionId,
                messages: updatedConvo.messages.map((m) => ({
                    role: m.role,
                    content: m.content,
                    createdAt: m.createdAt.toISOString(),
                })),
            };
            return res.json(response);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "OpenAI request failed";
            return res.status(502).json({ error: message });
        }
    });
    // 404 fallback
    app.use((_req, res) => res.status(404).json({ error: "Not Found" }));
    return app;
}
