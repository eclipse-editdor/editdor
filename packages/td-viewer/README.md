# ediTDor TDViewer

A read-only React 18 component for displaying a parsed Web of Things Thing Description (TD) or Thing Model (TM). It doesn't require an ediTDor provider, a Tailwind setup, or a connection to a device. Viewers can expand sections, search, and sort without changing the document.

## Install

```sh
npm install @bobur_2/td-viewer
```

```tsx
import { TDViewer } from "@bobur_2/td-viewer";
import "@bobur_2/td-viewer/style.css";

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

`TDViewerProps` is exported for TypeScript consumers. The package uses ESM and expects `react` and `react-dom` 18 in the consumer project. Import the package stylesheet once in the host app.

## Theming

Set any of the following CSS custom properties on an ancestor or on the viewer root using its optional `className` prop. Omitted tokens keep the built-in appearance. The package styles are scoped to the viewer; no Tailwind configuration or overrides of internal classes are needed.

| Custom property                                              | Role                                                        |
| ------------------------------------------------------------ | ----------------------------------------------------------- |
| `--td-viewer-surface`                                        | Viewer canvas and expanded affordance background            |
| `--td-viewer-surface-panel`                                  | Section panels and metadata labels                          |
| `--td-viewer-surface-badge`                                  | Form and link badge background                              |
| `--td-viewer-surface-tooltip`                                | Help tooltip background                                     |
| `--td-viewer-text`                                           | Primary text and tooltip text                               |
| `--td-viewer-text-muted`                                     | Metadata values, descriptions, and secondary text           |
| `--td-viewer-text-on-badge`                                  | Text on neutral badges                                      |
| `--td-viewer-text-on-accent`                                 | Sort icon and form or link address text                     |
| `--td-viewer-border`                                         | Structural dividers, such as the nested metadata rail       |
| `--td-viewer-icon`                                           | Help icons                                                  |
| `--td-viewer-input-surface`                                  | Search field background                                     |
| `--td-viewer-input-text`                                     | Search field text                                           |
| `--td-viewer-input-border`                                   | Search field border, transparent by default                 |
| `--td-viewer-input-placeholder`                              | Search placeholder, browser default when unset              |
| `--td-viewer-input-icon`                                     | Search icon                                                 |
| `--td-viewer-accent` / `--td-viewer-accent-hover`            | Sort button background and hover background                 |
| `--td-viewer-accent-read` / `--td-viewer-accent-write`       | Read and write form accents; links also use the read accent |
| `--td-viewer-accent-invoke` / `--td-viewer-accent-subscribe` | Action and event form accents                               |
| `--td-viewer-accent-neutral`                                 | Undefined form accent                                       |
| `--td-viewer-focus-ring`                                     | Keyboard focus outline, including disclosure summaries      |

Tokens accept CSS colors. Operation accents color the row tint, border, and badge label. When changing a surface, check contrast with its text, icons, and focus outline.

### Thing Model Catalog (TMC) integration

Replace TMC's local rules that recolor viewer internals with a token mapping on a host-owned class. For example, render `<TDViewer td={model} className="tmc-viewer" />` inside the catalog's themed layout:

```css
/* Example catalog palette names; use the corresponding TMC theme variables. */
.tmc-viewer {
  --td-viewer-surface: var(--tmc-page);
  --td-viewer-surface-panel: var(--tmc-panel);
  --td-viewer-surface-badge: var(--tmc-badge);
  --td-viewer-surface-tooltip: var(--tmc-panel);
  --td-viewer-text: var(--tmc-text);
  --td-viewer-text-muted: var(--tmc-text-secondary);
  --td-viewer-text-on-badge: var(--tmc-text);
  --td-viewer-text-on-accent: var(--tmc-on-accent);
  --td-viewer-border: var(--tmc-border);
  --td-viewer-icon: var(--tmc-text-secondary);
  --td-viewer-input-surface: var(--tmc-field);
  --td-viewer-input-text: var(--tmc-text);
  --td-viewer-input-border: var(--tmc-border);
  --td-viewer-input-placeholder: var(--tmc-text-secondary);
  --td-viewer-input-icon: var(--tmc-text-secondary);
  --td-viewer-accent: var(--tmc-accent);
  --td-viewer-accent-hover: var(--tmc-accent-hover);
  --td-viewer-accent-read: var(--tmc-read);
  --td-viewer-accent-write: var(--tmc-write);
  --td-viewer-accent-invoke: var(--tmc-invoke);
  --td-viewer-accent-subscribe: var(--tmc-subscribe);
  --td-viewer-accent-neutral: var(--tmc-neutral);
  --td-viewer-focus-ring: var(--tmc-focus);
}
```

Keep the mapping the same for light and dark. When TMC changes its palette variables through an ancestor's theme attribute or a media query, the mounted viewer updates in place, preserving search, sort, and disclosure state.

## Publish to npm

Run these commands from the repository root:

1. Confirm you have publish access to the `@bobur_2` scope. Set a new version before each release; npm won't let you publish the same name and version twice.
2. Install and build with `yarn install --frozen-lockfile` and `yarn build:viewer`.
3. Preview the tarball with `npm pack ./packages/td-viewer --dry-run`. It should contain the built JavaScript, CSS, public type declaration, license, manifest, and this README.
4. Sign in with `npm login`. Preview publication with `npm publish ./packages/td-viewer --access public --dry-run`.
5. Publish with `npm publish ./packages/td-viewer --access public`. Complete any authentication prompt in your terminal.

Publish `packages/td-viewer`, not the private editor app at the repository root.
