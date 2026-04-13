import React, { useEffect, useMemo, useState } from "react";
import { ChatInput } from "../components/ChatInput";
import { MessageList } from "../components/MessageList";
import { deleteConversationApi, getConversation, sendChat, type ChatMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { AdminUsersPage } from "./AdminUsersPage";

const SESSION_KEY = "ai_chat_session_id";

function readSessionId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSessionId(sessionId: string) {
  try {
    localStorage.setItem(SESSION_KEY, sessionId);
  } catch {
    // ignore
  }
}

/**
 * Chat page with message list and input.
 */
export function ChatPage() {
  const { user, logout } = useAuth();
  const [showAdmin, setShowAdmin] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(readSessionId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!sessionId) return;
      try {
        const convo = await getConversation(sessionId);
        if (cancelled) return;
        setMessages(convo.messages);
      } catch (err) {
        if (cancelled) return;
        setErrorText(err instanceof Error ? err.message : "Failed to load conversation");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  async function onSend() {
    const text = input.trim();
    if (!text) return;

    setErrorText(null);
    setLoading(true);
    try {
      const result = await sendChat({ sessionId, message: text });
      setSessionId(result.sessionId);
      writeSessionId(result.sessionId);
      setMessages(result.messages);
      setInput("");
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  }

  async function onDeleteHistory() {
    if (!sessionId) {
      setMessages([]);
      return;
    }
    const ok = window.confirm("确定删除当前对话历史吗？此操作不可恢复。");
    if (!ok) return;

    setErrorText(null);
    setLoading(true);
    try {
      await deleteConversationApi(sessionId);
      setMessages([]);
      setSessionId(null);
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chatPage">
      <header className="chatHeader">
        <div className="headerRow">
          <div className="title">XiaoAChen_AI 对话</div>
          <div className="headerRight">
            <span className="userTag">{user?.username}</span>
            {user?.role === "admin" ? (
              <button className="logoutButton" onClick={() => setShowAdmin((v) => !v)}>
                {showAdmin ? "返回聊天" : "用户管理"}
              </button>
            ) : null}
            {!showAdmin ? (
              <button className="logoutButton" onClick={onDeleteHistory} disabled={loading}>
                删除对话
              </button>
            ) : null}
            <button className="logoutButton" onClick={logout}>
              退出登录
            </button>
          </div>
        </div>
      </header>

      {showAdmin && user?.role === "admin" ? (
        <AdminUsersPage />
      ) : (
        <MessageList messages={messages} />
      )}

      {errorText ? <div className="errorBanner">{errorText}</div> : null}

      {!showAdmin ? (
        <ChatInput
          value={input}
          disabled={loading}
          onChange={setInput}
          onSend={onSend}
          canSend={canSend}
        />
      ) : null}
    </div>
  );
}

