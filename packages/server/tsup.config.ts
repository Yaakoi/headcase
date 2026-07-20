import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["cjs"],
  platform: "node",
  target: "node22",
  clean: true,
  // Inline le package workspace @headcase/shared (TS source pur, sans build) dans
  // le bundle → plus de résolution runtime de shared. Les deps npm (colyseus…)
  // restent externes et sont installées dans l'image de prod.
  noExternal: [/^@headcase\//],
});
