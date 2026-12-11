import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/", ".wrangler/", "public/mediapipe-wasm/", "node_modules/", "design/", ".agents/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js", "public/sw.js"],
    languageOptions: { globals: { ...globals.browser, ...globals.serviceworker } },
  },
  {
    files: ["server.js", "lan.js", "server/**/*.js", "worker/**/*.js", "tools/**/*.mjs", "eslint.config.js", "vite.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["desktop/**/*.cjs"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
  },
  {
    files: ["tests/**/*.js", "tests/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
