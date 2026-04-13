import { AxiosError } from "axios";
import { http } from "./http";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
  createdAt: string; // ISO
};

export type ChatResponse = {
  sessionId: string;
  messages: ChatMessage[];
};

export type ChatSendRequest = {
  sessionId?: string | null;
  message: string;
};

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: "user" | "admin";
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

/** 管理员用户列表单行（含时间） */
export type AdminUserRow = AuthUser & {
  createdAt: string;
  updatedAt: string;
};

export type AdminUsersResponse = {
  users: AdminUserRow[];
};

export type MeResponse = {
  user: AuthUser;
  token?: string;
};

function normalizeError(err: unknown): Error {
  if (err instanceof AxiosError) {
    const message = (err.response?.data as { error?: string } | undefined)?.error;
    return new Error(message ?? err.message);
  }
  return err instanceof Error ? err : new Error("Request failed");
}

/**
 * Load conversation messages by sessionId.
 */
export async function getConversation(sessionId: string): Promise<ChatResponse> {
  try {
    const res = await http.get<ChatResponse>(`/conversations/${encodeURIComponent(sessionId)}`);
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Send a chat message and return updated conversation.
 */
export async function sendChat(req: ChatSendRequest): Promise<ChatResponse> {
  try {
    const res = await http.post<ChatResponse>("/chat", {
      sessionId: req.sessionId ?? undefined,
      message: req.message,
    });
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Register user.
 */
export async function registerApi(input: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const res = await http.post<AuthResponse>("/auth/register", input);
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Login user.
 */
export async function loginApi(input: { account: string; password: string }): Promise<AuthResponse> {
  try {
    const res = await http.post<AuthResponse>("/auth/login", input);
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * 拉取当前用户（并同步管理员角色）；若返回 token 需写入本地。
 */
export async function getMeApi(): Promise<MeResponse> {
  try {
    const res = await http.get<MeResponse>("/auth/me");
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Load users list for admin page.
 */
export async function getAdminUsersApi(): Promise<AdminUsersResponse> {
  try {
    const res = await http.get<AdminUsersResponse>("/admin/users");
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Delete one conversation by sessionId.
 */
export async function deleteConversationApi(sessionId: string): Promise<{ ok: true }> {
  try {
    const res = await http.delete<{ ok: true }>(`/conversations/${encodeURIComponent(sessionId)}`);
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Clear all conversations for current user.
 */
export async function clearConversationsApi(): Promise<{ ok: true; deletedCount: number }> {
  try {
    const res = await http.delete<{ ok: true; deletedCount: number }>("/conversations");
    return res.data;
  } catch (err) {
    throw normalizeError(err);
  }
}

