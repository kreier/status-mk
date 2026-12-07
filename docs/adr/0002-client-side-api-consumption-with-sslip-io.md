# 0002: Client-Side API Consumption via sslip.io HTTPS and CORS

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The backend telemetry is produced by the `kreier/status` Docker container running on a Google Cloud `e2-micro` VM behind Caddy at `https://35.212.217.31.sslip.io/status/`.

We want users to visit `https://status-mk.web.app/status` (friendly branded domain) rather than an IP-derived `sslip.io` URL, while still displaying live host metrics, 90-day timeline, 52-week heatmap, and `tuptime` boot history.

Because `https://status-mk.web.app` is served over HTTPS, browsers block mixed-content requests to plain HTTP endpoints (`http://35.212.217.31/...`). Furthermore, Firebase Hosting static sites do not run server-side reverse proxies without Cloud Functions or Cloud Run.

## Decision

The `/status` page fetches JSON directly from the VM's Caddy HTTPS endpoint (`https://35.212.217.31.sslip.io/status/api/...`) using browser `fetch()` with CORS (`Access-Control-Allow-Origin: https://status-mk.web.app`).

- Endpoints used:
  - `GET /status/api/status`
  - `GET /status/api/history?days=90` and `?days=365`
  - `GET /status/api/tuptime`
  - `POST /status/api/check` and `POST /status/api/update`
- The base URL and VM IP are stored in a single file (`public/config.js`) and can also be temporarily overridden via `?api=<url>` query parameter for testing.

## Consequences

- **Positive:** Zero backend infrastructure needed on Firebase (no Cloud Functions billing or cold starts); `sslip.io` + Caddy provides valid Let's Encrypt TLS certificates for ephemeral/static VM IPs.
- **Negative:** If the `e2-micro` VM's external IP changes, `public/config.js` must be updated (and Caddy's `sslip.io` hostname updated). Cross-origin requests require the VM to keep `Access-Control-Allow-Origin` configured for `https://status-mk.web.app` (and `http://localhost:*` if local testing against live data is desired).
