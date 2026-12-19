import json from "@rollup/plugin-json";
import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";

export default {
  input: "src/border-card.ts",
  output: {
    file: "dist/border-card.js",
    format: "es",
  },
  // One copy of Lit: the progress-border package uses the card's own.
  plugins: [resolve({ dedupe: ["lit"] }), json(), typescript(), terser({ format: { comments: false } })],
};
