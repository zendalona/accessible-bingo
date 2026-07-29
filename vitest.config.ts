import path from "node:path";
import { defineConfig } from "vitest/config";

// Mirror tsconfig's "@/*" path alias so lib/ modules are testable.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
    },
  },
});
