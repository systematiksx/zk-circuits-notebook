import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // proving is slow-ish and the tests need build/ (npm run compile && npm run setup first)
    testTimeout: 60_000,
  },
});
