import { cpSync, mkdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The app serves its own copy of Pyodide, so it needs no other server at run time.
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
mkdirSync("public/pyodide", { recursive: true });
for (const file of files) cpSync(`node_modules/pyodide/${file}`, `public/pyodide/${file}`);

export default defineConfig({
  base: "./",
  plugins: [react()],
  worker: { format: "es" },
});
