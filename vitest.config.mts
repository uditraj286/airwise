import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": `${import.meta.dirname}/src` } },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.{ts,tsx}", "src/components/**/*.tsx", "src/app/api/**/*.ts", "src/proxy.ts"],
      // Types only, and a static SVG logo with no behaviour.
      exclude: ["src/lib/types.ts", "src/components/auth/GoogleMark.tsx"],
      thresholds: { lines: 95, functions: 90, branches: 84, statements: 92 },
    },
  },
});
