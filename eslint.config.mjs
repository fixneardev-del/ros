import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // The end-to-end suite builds here.
    ".next-e2e/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Generated agent skill assets are not application source.
    ".agents/**",
    // Agent scratch folders and the reference site kept for design
    // comparison are not application source either.
    "new layout/**",
    ".*/**",
  ]),
]);

export default eslintConfig;
