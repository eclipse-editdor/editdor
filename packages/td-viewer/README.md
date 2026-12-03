# ediTDor TDViewer

A read-only React 18 component for displaying a parsed Web of Things Thing Description (TD) or Thing Model (TM). It doesn't require an ediTDor provider, a Tailwind setup, or a connection to a device. Viewers can expand sections, search, and sort without changing the document.

## Install

```sh
npm install @editdor/td-viewer
```

```tsx
import { TDViewer } from "@editdor/td-viewer";
import "@editdor/td-viewer/style.css";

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

## Publish to npm

Run these commands from the repository root:

1. Confirm you have publish access to the `@editdor` scope. Otherwise, change `name` in `packages/td-viewer/package.json` to a name you can publish and update the install examples. Set a new version before each release; npm won't let you publish the same name and version twice.
2. Install and build with `yarn install --frozen-lockfile` and `yarn build:viewer`.
3. Preview the tarball with `npm pack ./packages/td-viewer --dry-run`. It should contain the built JavaScript, CSS, public type declaration, license, manifest, and this README.
4. Sign in with `npm login`. Preview publication with `npm publish ./packages/td-viewer --access public --dry-run`.
5. Publish with `npm publish ./packages/td-viewer --access public`. Complete any authentication prompt in your terminal.

Publish `packages/td-viewer`, not the private editor app at the repository root.
