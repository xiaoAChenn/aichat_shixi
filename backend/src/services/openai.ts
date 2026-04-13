import OpenAI from "openai";

type ChatRole = "user" | "assistant";

export type OpenAIModelMessage = {
  role: ChatRole | "system";
  content: string;
};

export const openaiChatCompletion = {
  /**
   * Build `messages` array for OpenAI Chat Completions.
   */
  buildModelMessages: ({
    systemPrompt,
    history,
    newUserMessage,
    maxHistoryMessages,
  }: {
    systemPrompt?: string;
    history: Array<{ role: ChatRole; content: string; createdAt: Date }>;
    newUserMessage: string;
    maxHistoryMessages: number;
  }) => {
    const prompt = (systemPrompt ?? "You are a helpful assistant.").trim();
    const safeHistory = (history ?? []).slice(-maxHistoryMessages);

    const modelMessages: OpenAIModelMessage[] = [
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
  generate: async ({ modelMessages }: { modelMessages: OpenAIModelMessage[] }) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Missing environment variable: OPENAI_API_KEY");

    const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
    const baseURL = process.env.OPENAI_BASE_URL;

    const client = new OpenAI({ apiKey, baseURL });
    const completion = await client.chat.completions.create({
      model,
      messages: modelMessages,
    });

    const text = completion.choices?.[0]?.message?.content ?? "";
    return text.trim();
  },
};

