# AGENTS.md

This file provides structured guidance for AI coding agents and human contributors working in the `kreier/status-mk` repository.

## Project Overview

`status-mk` is a zero-build static web portal hosted on Firebase Hosting (`https://status-mk.web.app`). It fronts an experimental Google Cloud `e2-micro` VM (2 vCPUs, 1 GB RAM) running Caddy and the [`kreier/status`](https://github.com/kreier/status) Docker container.

Key goals:
1. Present a clean, easily adjustable landing page at `https://status-mk.web.app/`.
2. Serve a dedicated `/status` dashboard at `https://status-mk.web.app/status` that fetches live telemetry from the VM's `kreier/status` REST API over HTTPS + CORS (`https://35.212.217.31.sslip.io/status/api`).
3. Provide an informative GitHub Actions CI/CD workflow status page at `https://status-mk.web.app/workflows`.
4. Document architectural decisions in `docs/adr/` and maintain automated validation via GitHub Actions.

## Repository Map

```text
.
├── .firebaserc                    # Firebase project binding ("status-mk")
├── firebase.json                  # Firebase Hosting config (public/, cleanUrls, headers)
├── AGENTS.md                      # Agent instructions & repository conventions
├── README.md                      # Human-facing project overview
├── docs/
│   ├── pages/
│   │   └── index.html             # Project info site for kreier.github.io/status-mk
│   └── adr/                       # Architecture Decision Records (MADR-lite)
│       ├── README.md
│       ├── 0001-static-site-on-firebase-hosting.md
│       ├── 0002-client-side-api-consumption-with-sslip-io.md
│       ├── 0003-agentic-repository-structure.md
│       └── 0004-github-actions-ci-cd-and-workflow-site.md
├── public/                        # Firebase Hosting document root
│   ├── config.js                  # Central config: VM IP, API base URL, repo, and links
│   ├── index.html                 # Landing page (https://status-mk.web.app/)
│   ├── assets/
│   │   ├── styles.css             # Shared design system & responsive styles
│   │   └── app.js                 # Shared navigation, theme, and helper utilities
│   ├── status/
│   │   ├── index.html             # Live VM status dashboard (/status)
│   │   └── status.js              # API client & visualizations (Overview, 90d, 52w, Tuptime)
│   └── workflows/
│       ├── index.html             # Informative GitHub Actions workflow site (/workflows)
│       └── workflows.js           # Live GitHub Actions API client & pipeline viewer
└── .github/
    └── workflows/
        ├── ci.yml                 # Static validation (HTML/JSON/JS/ADR checks)
        ├── firebase-hosting.yml   # Deploy to Firebase Hosting (live on main, preview on PR)
        └── pages.yml              # Publish docs/pages/ to kreier.github.io/status-mk
```

## Common Tasks & Conventions

### Updating the VM IP or Links
- Edit **`public/config.js`** only. Do not hardcode `35.212.217.31` or `35.212.217.31.sslip.io` in HTML or other JS files.
- `SITE_CONFIG.vm.ip` and `SITE_CONFIG.vm.apiBase` control where `/status` and the landing page status pill fetch data.
- `SITE_CONFIG.links` controls the cards rendered on the landing page. Add, reorder, or categorize links there.

### Adding an Architecture Decision Record (ADR)
1. Create `docs/adr/NNNN-short-kebab-title.md` using the next sequential 4-digit number.
2. Include sections: `Status`, `Date`, `Context`, `Decision`, and `Consequences`.
3. Add a row to the table in `docs/adr/README.md`.

### Coding Standards
- **Zero-build static assets**: Keep `public/` pure HTML5, modern CSS, and standard ES modules (`type="module"`). Do not introduce `node_modules` or bundlers unless a new ADR supersedes ADR-0001.
- **Security & XSS**: Never interpolate untrusted API strings into `innerHTML`. Use `textContent` or explicit DOM element builders.
- **Accessibility**: Maintain semantic HTML, keyboard focus states, and sufficient color contrast in both dark and light themes.
- **No secrets in repo**: Never commit Firebase service account keys or tokens. CI uses `FIREBASE_SERVICE_ACCOUNT_STATUS_MK` stored in GitHub Repository Secrets.

## Verification

Before committing changes:
1. Validate JS syntax: `node --check public/config.js public/assets/app.js public/status/status.js public/workflows/workflows.js` (if Node.js is available).
2. Validate JSON files: `python3 -m json.tool firebase.json > /dev/null && python3 -m json.tool .firebaserc > /dev/null`.
3. Serve `public/` locally (e.g., `python3 -m http.server 8080 --directory public`) and verify `/`, `/status/`, and `/workflows/` render cleanly with no console errors.
