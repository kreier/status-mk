# VM Deployment & Verification (`instance-20261206-065442`, `us-west1`)

Configuration templates for the Google Cloud `e2-micro` VM (2 vCPUs, 1 GB RAM + swap) running Docker and Caddy.

## 1. Apply on the VM

Copy `vm/docker-compose.yml` and `vm/Caddyfile` to the VM (under `/src` alongside the existing `status` setup, and `/etc/caddy/Caddyfile`).

If `ghcr.io/kreier/googletrans-test:latest` listens on a port other than `8080`, inspect its exposed port and set `GOOGLETRANS_CONTAINER_PORT` in `.env`:

```bash
docker inspect --format='{{json .Config.ExposedPorts}}' ghcr.io/kreier/googletrans-test:latest
```

Pull and start both containers bound to `127.0.0.1`:

```bash
docker compose pull
docker compose up -d
docker compose ps
```

Validate and reload Caddy:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## 2. Deploy Firebase Functions & Hosting (from workstation)

```bash
npm --prefix functions install
firebase deploy --only functions,hosting
```

## 3. Verify End-to-End

```bash
curl -i https://status-mk.web.app/status/
curl -i https://status-mk.web.app/translate/
```
