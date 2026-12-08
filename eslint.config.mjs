import js from "@eslint/js";
import globals from "globals";
export default [
  js.configs.recommended,
  {
    files: ["**/*.mjs"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { "no-unused-vars": ["error", { args: "none" }] },
  },
  {
    files: ["src/sw.js"],
    languageOptions: { globals: globals.serviceworker },
  },
];
