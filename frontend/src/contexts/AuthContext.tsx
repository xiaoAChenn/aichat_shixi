import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getToken, setToken } from "../services/http";
import { getMeApi, loginApi, registerApi, type AuthUser } from "../services/api";

type AuthContextValue = {
  token: string | null;
  user: AuthUser | null;
  login: (account: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthed: boolean;
};

const USER_KEY = "ai_chat_user";

function readUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as Partial<AuthUser>;
    if (!u.id || !u.username || !u.email) return null;
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}

function writeUser(user: AuthUser | null) {
  if (!user) {
    localStorage.removeItem(USER_KEY);
    return;
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provide auth state and auth actions.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<AuthUser | null>(() => readUser());

  /**
   * 应用启动时根据服务端同步角色（ADMIN_EMAILS 变更后无需重新登录即可更新 JWT）。
   */
  useEffect(() => {
    let cancelled = false;
    const t = getToken();
    const u = readUser();
    if (!t || !u) return () => { cancelled = true; };

    getMeApi()
      .then((me) => {
        if (cancelled) return;
        if (me.token) setToken(me.token);
        writeUser(me.user);
        setTokenState(me.token ?? t);
        setUser(me.user);
      })
      .catch(() => {
        if (cancelled) return;
        setToken(null);
        writeUser(null);
        setTokenState(null);
        setUser(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function login(account: string, password: string) {
    const data = await loginApi({ account, password });
    setToken(data.token);
    writeUser(data.user);
    setTokenState(data.token);
    setUser(data.user);
  }

  async function register(username: string, email: string, password: string) {
    const data = await registerApi({ username, email, password });
    setToken(data.token);
    writeUser(data.user);
    setTokenState(data.token);
    setUser(data.user);
  }

  function logout() {
    setToken(null);
    writeUser(null);
    setTokenState(null);
    setUser(null);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      login,
      register,
      logout,
      isAuthed: Boolean(token && user),
    }),
    [token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Consume auth context.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

