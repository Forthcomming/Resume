import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    clearMocks: true,
    // redcowork-demo is a separate Vite app with its own toolchain.
    exclude: [...configDefaults.exclude, "redcowork-demo/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
