import React from "react";

type Props = {
  value: string;
  disabled?: boolean;
  canSend: boolean;
  onChange: (v: string) => void;
  onSend: () => void;
};

/**
 * Chat input with textarea and send button.
 */
export function ChatInput({ value, disabled, canSend, onChange, onSend }: Props) {
  return (
    <div className="chatInputWrap">
      <textarea
        className="chatInput"
        value={value}
        disabled={disabled}
        placeholder="输入消息，然后回车发送（Shift+回车换行）"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }}
      />
      <button className="sendButton" onClick={onSend} disabled={!canSend}>
        {disabled ? "发送中..." : "发送"}
      </button>
    </div>
  );
}

