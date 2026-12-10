# VM Deployment & Verification (`instance-20261206-065442`, `us-west1`)

Configuration and setup script for organizing the Google Cloud `e2-micro` VM (2 vCPUs, 1 GB RAM + swap) under `/srv/status-mk/`.

## Directory Layout on the VM

```text
/srv/status-mk/
├── .env                 # Port overrides (created by vm/setup-srv.sh)
└── docker-compose.yml   # status (127.0.0.1:8080) + googletrans-test (127.0.0.1:8081)
```

## 1. Set Up `/srv/status-mk/` on the VM

Clone or pull `kreier/status-mk` (branch `feat/vm-proxy` while staging, or `main` after merge), and if `status` is currently running from `/src`, stop the old container first so port `8080` is free:

```bash
# On the VM (if status is currently running from /src):
# docker compose -f /src/docker-compose.yml down   # or: docker stop status && docker rm status

sudo bash vm/setup-srv.sh
```

`vm/setup-srv.sh` will:
1. Create `/srv/status-mk/` and copy `vm/docker-compose.yml` into it.
2. Pull `ghcr.io/kreier/status:latest` and `ghcr.io/kreier/googletrans-test:latest`.
3. Print `ExposedPorts` for `googletrans-test` and create `/srv/status-mk/.env` (edit `GOOGLETRANS_CONTAINER_PORT` if it is not `8080`, then re-run `docker compose -f /srv/status-mk/docker-compose.yml up -d`).
4. Start both containers bound to `127.0.0.1`.

## 2. Update Caddy on the VM

Copy `vm/Caddyfile` to `/etc/caddy/Caddyfile` (or merge the `/translate*` and `/googletrans-test*` blocks into your existing `/etc/caddy/Caddyfile`), then validate and reload:

```bash
sudo cp vm/Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## 3. Deploy Firebase Functions & Hosting

Once merged to `main`, GitHub Actions (`.github/workflows/firebase-hosting.yml`) runs `firebase deploy --only functions,hosting`. To deploy manually from your workstation:

```bash
npm --prefix functions install
firebase deploy --only functions,hosting
```

## 4. Verify End-to-End

```bash
curl -i https://status-mk.web.app/status/
curl -i https://status-mk.web.app/translate/
```
