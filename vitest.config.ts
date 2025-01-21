import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // proving is slow-ish and the tests need build/ (npm run compile && npm run setup first)
    testTimeout: 60_000,
    // the witness calculator console.error()s every failed assert, and failing on purpose is
    // half of what the tests do
    onConsoleLog: (log) => !log.startsWith("ERROR:"),
  },
});
