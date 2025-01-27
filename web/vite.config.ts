import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // main.ts uses top-level await, vite's default target (es2020 / chrome87) doesn't allow it.
    // snarkjs needs BigInt + wasm anyway so nothing older works regardless
    target: "es2022",
  },
});
