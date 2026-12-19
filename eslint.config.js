import js from "@eslint/js";
import globals from "globals";

import { HOST_GLOBALS, NODE_TYPES } from "./scripts/lib/runtime.js";

// What the Claude widget host provides to widget.js.
const widgetHost = Object.fromEntries(
  [...NODE_TYPES, ...HOST_GLOBALS].map(name => [name, "readonly"]),
);

export default [
  { ignores: ["node_modules/"] },
  js.configs.recommended,
  {
    rules: {
      eqeqeq: "error",
      "no-shadow": "error",
      "prefer-const": "error",
    },
  },
  {
    files: ["scripts/**/*.js", "eslint.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["gallery/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["design-system/**/*.js", "widgets/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: { ...widgetHost, widget: "writable" },
    },
  },
];
