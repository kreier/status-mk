# status-mk

Static web portal for [status-mk.web.app](https://status-mk.web.app), fronting an experimental Google Cloud `e2-micro` VM (2 vCPUs, 1 GB memory) running Caddy and the [`kreier/status`](https://github.com/kreier/status) Docker container.

## Features

- **Landing Page (`/`)**: Clean, responsive portal with configurable service/project links (`public/config.js`) and a live VM health indicator.
- **Live VM Status Dashboard (`/status`)**: Fetches real-time telemetry from `https://35.212.217.31.sslip.io/status/api` over HTTPS + CORS—displaying host metrics, `tuptime` statistics, 90-day uptime timeline, 52-week availability heatmap, boot records, and update checks.
- **GitHub Actions Workflow Site (`/workflows`)**: Informative CI/CD overview showing pipeline architecture, workflow definitions, and live run history from the GitHub Actions API.
- **Agentic Repository**: Includes [`AGENTS.md`](AGENTS.md), Architecture Decision Records in [`docs/adr/`](docs/adr/README.md), and automated GitHub Actions CI/CD.

## Quick Start

Serve the static site locally:

```bash
python3 -m http.server 8080 --directory public
```

Then open:
- `http://localhost:8080/` — Landing page
- `http://localhost:8080/status/` — Live VM status dashboard
- `http://localhost:8080/workflows/` — GitHub Actions workflow site

> **Note:** Live `/status` API requests from `localhost` will only succeed if the VM's Caddy CORS configuration allows your origin; otherwise, the page displays a clear connection diagnostic and lets you test or inspect the endpoint.

## Adjusting Links or VM IP

Edit [`public/config.js`](public/config.js) to update the VM IP / `apiBase` or add/remove cards on the landing page—no build step required.

## Deployment

Pushes to `main` automatically validate and deploy to Firebase Hosting via [`.github/workflows/firebase-hosting.yml`](.github/workflows/firebase-hosting.yml). Set the `FIREBASE_SERVICE_ACCOUNT_STATUS_MK` repository secret in GitHub to enable automated deploys.

## Documentation

- [Architecture Decision Records](docs/adr/README.md)
- [Agent Instructions (`AGENTS.md`)](AGENTS.md)
