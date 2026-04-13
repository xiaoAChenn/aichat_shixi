"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.openaiChatCompletion = void 0;
const openai_1 = __importDefault(require("openai"));
exports.openaiChatCompletion = {
    /**
     * Build `messages` array for OpenAI Chat Completions.
     */
    buildModelMessages: ({ systemPrompt, history, newUserMessage, maxHistoryMessages, }) => {
        const prompt = (systemPrompt ?? "You are a helpful assistant.").trim();
        const safeHistory = (history ?? []).slice(-maxHistoryMessages);
        const modelMessages = [
            { role: "system", content: prompt },
            ...safeHistory.map((m) => ({
                role: m.role,
                content: m.content,
            })),
            { role: "user", content: newUserMessage },
        ];
        return { modelMessages };
    },
    /**
     * Call OpenAI and return assistant text.
     */
    generate: async ({ modelMessages }) => {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey)
            throw new Error("Missing environment variable: OPENAI_API_KEY");
        const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
        const baseURL = process.env.OPENAI_BASE_URL;
        const client = new openai_1.default({ apiKey, baseURL });
        const completion = await client.chat.completions.create({
            model,
            messages: modelMessages,
        });
        const text = completion.choices?.[0]?.message?.content ?? "";
        return text.trim();
    },
};
