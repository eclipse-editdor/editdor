import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "viewer-license",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "LICENSE.md",
          source: readFileSync(new URL("./LICENSE.md", import.meta.url)),
        });
      },
    },
  ],
  publicDir: false,
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          content: [
            "./src/components/TDViewer/**/*.tsx",
            "./src/components/base/{Icon,InfoIconWrapper}.tsx",
          ],
          important: ".editdor-td-viewer",
          corePlugins: { preflight: false },
          theme: {
            extend: {
              colors: {
                formBlue: "#0a84ff",
                formRed: "#ff453a",
                formGreen: "#30d158",
                formOrange: "#ff9f0a",
                blue: { 500: "#005a9c" },
                gray: {
                  300: "#48484a",
                  400: "#3a3a3c",
                  500: "#28282a",
                  600: "#1c1c1e",
                },
              },
            },
          },
          safelist: [
            { pattern: /^(bg|border|text)-form(Blue|Red|Green|Orange)$/ },
          ],
        }),
      ],
    },
  },
  build: {
    outDir: "packages/td-viewer/dist",
    lib: {
      entry: "src/viewer-entry.ts",
      formats: ["es"],
      fileName: "viewer",
    },
    rollupOptions: {
      external: /^(react|react-dom)(\/|$)/,
    },
  },
});
