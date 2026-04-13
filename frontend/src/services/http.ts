import axios from "axios";

const TOKEN_KEY = "ai_chat_token";

/**
 * Store auth token.
 */
export function setToken(token: string | null) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Read auth token.
 */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export const http = axios.create({
  baseURL: "/api",
});

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

