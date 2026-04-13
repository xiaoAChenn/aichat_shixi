import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Vite 配置在 Node 环境运行，但当前前端 TS 类型未引入 Node.js。
 * 用最小声明避免 IDE 报错：找不到名称 `process`。
 */
declare const process: { env: Record<string, string | undefined> };

/**
 * Vite dev config uses proxy to avoid CORS in local development.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: process.env.VITE_API_TARGET ?? "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});

