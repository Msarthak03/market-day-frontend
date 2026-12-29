import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwind()],
  server: {
    proxy: {
      "/api": loadEnv(mode, ".", "").BACKEND_ORIGIN || "http://localhost:8080",
    },
  },
}));
