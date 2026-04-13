import React from "react";
import { ChatPage } from "./pages/ChatPage";
import { AuthPage } from "./pages/AuthPage";
import { useAuth } from "./contexts/AuthContext";

/**
 * App root.
 */
export function App() {
  const { isAuthed } = useAuth();

  return (
    <div className="appShell">
      {isAuthed ? <ChatPage /> : <AuthPage />}
    </div>
  );
}

