import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": "off",
      // `catch {}` is used deliberately for best-effort calls (storage, GPS)
      "no-empty": ["error", { allowEmptyCatch: true }],
      // ~460 existing `any` types: reported as warnings so they stay visible
      // without blocking CI. Lower the count over time, then make it an error.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    // Edge functions run on Deno with URL imports that this project's
    // TypeScript setup cannot resolve, so some opt out of type checking.
    files: ["supabase/functions/**/*.ts"],
    rules: {
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-nocheck": false }],
    },
  }
);
