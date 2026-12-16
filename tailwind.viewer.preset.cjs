// Shared by the editor build and the standalone viewer package build.
const token = (name, fallback) => `var(--td-viewer-${name}, ${fallback})`;
const mix = (color, percent) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const text = token("text", "#f5f5f7");
const muted = token("text-muted", "#a1a1a6");
const border = token("border", "#38383a");
const accent = token("accent", "#0a84ff");

const tones = {
  read: token("accent-read", "#0a84ff"),
  write: token("accent-write", "#bf5af2"),
  invoke: token("accent-invoke", "#30d158"),
  subscribe: token("accent-subscribe", "#ff9f0a"),
  neutral: token("accent-neutral", "#8e8e93"),
  danger: "#ff453a",
};

const toneColors = Object.fromEntries(
  Object.entries(tones).flatMap(([name, color]) => [
    [name, color],
    [`${name}-soft`, mix(color, 14)],
  ])
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        tdv: {
          canvas: token("surface", "#1c1c1e"),
          panel: token("surface-panel", "#242426"),
          hover: mix(text, 5),
          line: border,
          text,
          muted,
          chip: token("surface-badge", mix(text, 8)),
          "chip-text": token("text-on-badge", "#d1d1d6"),
          icon: token("icon", "#8e8e93"),
          input: token("input-surface", "#242426"),
          "input-text": token("input-text", "#f5f5f7"),
          "input-border": token("input-border", border),
          "input-placeholder": token("input-placeholder", "#8e8e93"),
          "input-icon": token("input-icon", "#8e8e93"),
          accent,
          "accent-soft": mix(accent, 30),
          focus: token("focus-ring", "#60a5fa"),
          ...toneColors,
        },
      },
      transitionTimingFunction: {
        "tdv-out": "cubic-bezier(0.23, 1, 0.32, 1)",
      },
    },
  },
  plugins: [
    ({ addVariant }) => {
      addVariant(
        "hover-fine",
        "@media (hover: hover) and (pointer: fine) { &:hover }"
      );
    },
  ],
};
