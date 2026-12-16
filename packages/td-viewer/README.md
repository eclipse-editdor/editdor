# ediTDor TDViewer

A read-only React 18 component for displaying a parsed Web of Things Thing Description (TD) or Thing Model (TM). It doesn't require an ediTDor provider, a Tailwind setup, or a connection to a device. Viewers can expand sections, search, and sort without changing the document.

## Install

```sh
npm install @editdor/viewer
```

```tsx
import { TDViewer } from "@editdor/viewer";
import "@editdor/viewer/style.css";

export function ViewerPage() {
  return (
    <TDViewer
      td={{
        "@context": "https://www.w3.org/2022/wot/td/v1.1",
        title: "Greenhouse",
        securityDefinitions: { nosec_sc: { scheme: "nosec" } },
        security: "nosec_sc",
      }}
    />
  );
}
```

`TDViewerProps` is exported for TypeScript consumers. The package uses ESM and declares `react` and `react-dom` `^18.2.0` as peer dependencies. Import the package stylesheet once in the host app.

## Theming

Set any of the following CSS custom properties on an ancestor or on the viewer root using its optional `className` prop. Omitted tokens keep the built-in appearance. The package styles are scoped to the viewer; no Tailwind configuration or overrides of internal classes are needed.

| Custom property                                              | Role                                                            |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| `--td-viewer-surface`                                        | Viewer canvas                                                   |
| `--td-viewer-surface-panel`                                  | Metadata card, affordance lists, and form or link rows          |
| `--td-viewer-surface-badge`                                  | Neutral chips: counts, types, and array values                  |
| `--td-viewer-surface-tooltip`                                | Help tooltip background                                         |
| `--td-viewer-text`                                           | Primary text, addresses, and tooltip text                       |
| `--td-viewer-text-muted`                                     | Metadata keys, descriptions, and secondary text                 |
| `--td-viewer-text-on-badge`                                  | Text on neutral chips                                           |
| `--td-viewer-border`                                         | Card and row borders, dividers, and the nested metadata rail    |
| `--td-viewer-icon`                                           | Help icons and disclosure chevrons                              |
| `--td-viewer-input-surface`                                  | Search field background                                         |
| `--td-viewer-input-text`                                     | Search field text                                               |
| `--td-viewer-input-border`                                   | Search field border, follows `--td-viewer-border` when unset    |
| `--td-viewer-input-placeholder`                              | Search placeholder                                              |
| `--td-viewer-input-icon`                                     | Search icon                                                     |
| `--td-viewer-accent`                                         | Search match highlight                                          |
| `--td-viewer-accent-read` / `--td-viewer-accent-write`       | Read and write operation badges; links also use the read accent |
| `--td-viewer-accent-invoke` / `--td-viewer-accent-subscribe` | Invoke and observe or subscribe operation badges                |
| `--td-viewer-accent-neutral`                                 | Unobserve, unsubscribe, and undefined operation badges          |
| `--td-viewer-focus-ring`                                     | Keyboard focus outline, including disclosure summaries          |

Tokens accept CSS colors. Operation accents color the badge label and, at low opacity, its background. `--td-viewer-accent-hover` and `--td-viewer-text-on-accent` are no longer read by the viewer. When changing a surface, check contrast with its text, icons, and focus outline.

### Host theme integration

Map your app's palette to viewer tokens on a host-owned class. For example, render `<TDViewer td={model} className="app-viewer" />` inside your themed layout:

```css
.app-viewer {
  --td-viewer-surface: var(--app-page);
  --td-viewer-surface-panel: var(--app-panel);
  --td-viewer-surface-badge: var(--app-badge);
  --td-viewer-surface-tooltip: var(--app-panel);
  --td-viewer-text: var(--app-text);
  --td-viewer-text-muted: var(--app-text-secondary);
  --td-viewer-text-on-badge: var(--app-text);
  --td-viewer-border: var(--app-border);
  --td-viewer-icon: var(--app-text-secondary);
  --td-viewer-input-surface: var(--app-field);
  --td-viewer-input-text: var(--app-text);
  --td-viewer-input-border: var(--app-border);
  --td-viewer-input-placeholder: var(--app-text-secondary);
  --td-viewer-input-icon: var(--app-text-secondary);
  --td-viewer-accent: var(--app-accent);
  --td-viewer-accent-read: var(--app-read);
  --td-viewer-accent-write: var(--app-write);
  --td-viewer-accent-invoke: var(--app-invoke);
  --td-viewer-accent-subscribe: var(--app-subscribe);
  --td-viewer-accent-neutral: var(--app-neutral);
  --td-viewer-focus-ring: var(--app-focus);
}
```

Keep the mapping the same for light and dark. When your app changes its palette variables through an ancestor's theme attribute or a media query, the mounted viewer updates in place, preserving search, sort, and disclosure state.

## Publish to npm

Run these commands from the repository root:

1. Confirm you have publish access to the `@editdor` scope. Set a new version before each release; npm won't let you publish the same name and version twice.
2. Install and build with `yarn install --frozen-lockfile` and `yarn build:viewer`.
3. Preview the tarball with `npm pack ./packages/td-viewer --dry-run`. It should contain the built JavaScript, CSS, public type declaration, license, manifest, and this README.
4. Sign in with `npm login`. Preview publication with `npm publish ./packages/td-viewer --dry-run`.
5. Publish with `npm publish ./packages/td-viewer`. The package manifest sets public access. Complete any authentication prompt in your terminal.

Publish `packages/td-viewer`, not the private editor app at the repository root.
