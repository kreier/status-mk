# 0001: Static Site on Firebase Hosting Without a Build Step

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

`status-mk` needs to serve a clean, fast landing page and a `/status` dashboard at `https://status-mk.web.app`. The site is experimental, frequently tweaked (adding links, adjusting UI, updating the target VM IP), and maintained by both a human developer and AI agents.

Introducing a JavaScript framework with a bundler (e.g., Vite, Next.js, Webpack) would add `package.json`, `node_modules`, dependency churn, and a mandatory build step before every preview or deploy.

## Decision

Host the site on **Firebase Hosting** (`firebase.json` pointing to `public/` with `cleanUrls: true`) using **zero-build static HTML5, CSS3, and native ES Modules**.

- `public/index.html` serves `/`.
- `public/status/index.html` serves `/status` (clean URL without `.html` or trailing slash issues).
- `public/workflows/index.html` serves `/workflows`.

## Consequences

- **Positive:** Instant local preview with any static server (`python3 -m http.server`), zero npm dependencies to audit or break, trivial diffs for humans and AI agents, and fast global CDN delivery via Firebase Hosting.
- **Negative:** No JSX or compile-time TypeScript checking; mitigated by strict modular JS structure, `node --check` syntax validation in CI, and explicit DOM helper functions.
