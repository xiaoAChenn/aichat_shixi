import React, { useEffect, useRef } from "react";
import type { ChatMessage } from "../services/api";

type Props = {
  messages: ChatMessage[];
};

/**
 * Messages list with auto-scroll.
 */
export function MessageList({ messages }: Props) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  return (
    <div className="messageList" role="log" aria-live="polite">
      {messages.map((m, idx) => {
        const isUser = m.role === "user";
        return (
          <div
            key={`${m.role}-${m.createdAt}-${idx}`}
            className={isUser ? "messageRow user" : "messageRow assistant"}
          >
            <div className="messageBubble">
              <div className="messageMeta">{isUser ? "你" : "AI"}</div>
              <div className="messageContent">{m.content}</div>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}

