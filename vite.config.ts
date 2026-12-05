import { defineConfig } from "vitest/config";
import { searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom", "motion"],
  },
  server: {
    fs: {
      allow: [searchForWorkspaceRoot(process.cwd()), "../c7one-dev"],
    },
  },
  base: "/reward-system/",
  test: {
    environment: "jsdom",
  },
});
