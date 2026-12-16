import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import viewerPreset from "./tailwind.viewer.preset.cjs";

const token = (name: string, fallback: string) =>
  `var(--td-viewer-${name}, ${fallback})`;

const tinted = (color: string) =>
  `color-mix(in srgb, ${color} calc(var(--tw-bg-opacity, 1) * 100%), transparent)`;

const formColors = {
  formBlue: token("accent-read", "#0a84ff"),
  formRed: token("accent-write", "#ff453a"),
  formGreen: token("accent-invoke", "#30d158"),
  formOrange: token("accent-subscribe", "#ff9f0a"),
};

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
          presets: [viewerPreset],
          content: [
            "./src/components/TDViewer/**/*.{ts,tsx}",
            "./src/components/base/{Icon,InfoIconWrapper}.tsx",
          ],
          important: ".editdor-td-viewer",
          corePlugins: { preflight: false },
          theme: {
            extend: {
              colors: {
                ...formColors,
              },
              backgroundColor: {
                formBlue: tinted(formColors.formBlue),
                formRed: tinted(formColors.formRed),
                formGreen: tinted(formColors.formGreen),
                formOrange: tinted(formColors.formOrange),
                white: token("surface-badge", "#fff"),
                blue: {
                  500: token("accent", "#005a9c"),
                  600: token("accent-hover", "#2563eb"),
                },
                gray: {
                  300: tinted(token("accent-neutral", "#48484a")),
                  400: token("border", "#3a3a3c"),
                  500: token("surface", "#28282a"),
                  600: token("surface-panel", "#1c1c1e"),
                },
              },
              textColor: {
                white: token("text", "#fff"),
                black: token("text-on-badge", "#000"),
                gray: {
                  300: token("text-muted", "#48484a"),
                  400: token("text-muted", "#3a3a3c"),
                  600: token("text-muted", "#1c1c1e"),
                },
              },
              borderColor: {
                gray: {
                  300: token("accent-neutral", "#48484a"),
                  500: token("border", "#28282a"),
                },
              },
            },
          },
          safelist: [
            { pattern: /^(bg|border|text)-form(Blue|Red|Green|Orange)$/ },
          ],
        }),
        {
          postcssPlugin: "scope-viewer-tooltip",
          Once(root) {
            root.walkRules((rule) => {
              if (!rule.source?.input.file?.endsWith("react-tooltip.min.css")) {
                return;
              }
              rule.selectors = rule.selectors.map((selector) =>
                selector === ":root"
                  ? ".editdor-td-viewer"
                  : `.editdor-td-viewer ${selector}`
              );
            });
          },
        },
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
