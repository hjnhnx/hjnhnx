import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Ride or Die City (three.js): each frame moves things by writing to refs and three.js objects, outside React's
  // render, as react-three-fiber is meant to be used; React's immutability rules don't fit that loop.
  {
    files: ["src/components/city/**"],
    rules: { "react-hooks/immutability": "off", "react-hooks/use-memo": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // separate Node app (Socket.IO game server, deployed on Render)
    "game-server/**",
  ]),
]);

export default eslintConfig;
