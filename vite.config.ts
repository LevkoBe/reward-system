import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom", "motion"],
  },
  base: "/reward-system/",
  test: {
    environment: "jsdom",
    env: { TZ: "Europe/Kyiv" },
  },
});
