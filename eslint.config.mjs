import next from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import sonarjs from "eslint-plugin-sonarjs";

const config = [
  ...next,
  ...nextTs,
  // SonarJS code-smell rules (nested conditionals, complexity, unsafe regexes…) for app code.
  {
    ...sonarjs.configs.recommended,
    files: ["src/**/*.{ts,tsx}"],
    rules: { ...sonarjs.configs.recommended.rules, "sonarjs/cognitive-complexity": ["error", 15] },
  },
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "next-env.d.ts",
      "scripts/demo/**",
    ],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": "error",
    },
  },
  // Reviewed security hotspot: location is read only when the user taps "Use my location", and it is
  // rounded before leaving the device (see SECURITY.md).
  { files: ["src/lib/geocodeClient.ts"], rules: { "sonarjs/no-intrusive-permissions": "off" } },
  // The logger is the one place allowed to write to the console.
  { files: ["src/lib/log.ts"], rules: { "no-console": "off" } },
];
export default config;
