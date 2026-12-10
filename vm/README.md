# VM Deployment & Verification (`instance-20261206-065442`, `us-west1`)

Configuration and setup script for the Google Cloud `e2-micro` VM (2 vCPUs, 1 GB RAM + swap), following a per-container `/srv/<service>/` layout.

## Directory Layout on the VM

```text
/srv/
├── status/
│   └── docker-compose.yml   # Existing kreier/status (127.0.0.1:8080)
└── googletrans-test/
    ├── .env                 # Port overrides (created by vm/setup-srv.sh)
    └── docker-compose.yml   # ghcr.io/kreier/googletrans-test (127.0.0.1:8081)
```

## 1. Set Up `/srv/googletrans-test/` on the VM

Clone or pull `kreier/status-mk` (branch `feat/vm-proxy` while staging, or `main` after merge), then run:

```bash
sudo bash vm/setup-srv.sh
```

`vm/setup-srv.sh` leaves `/srv/status/` untouched and:
1. Creates `/srv/googletrans-test/` and copies `vm/googletrans-test/docker-compose.yml` into it.
2. Pulls `ghcr.io/kreier/googletrans-test:latest` and prints its `ExposedPorts`.
3. Creates `/srv/googletrans-test/.env` (update `GOOGLETRANS_CONTAINER_PORT` if `ExposedPorts` is not `8080`, then re-run `docker compose -f /srv/googletrans-test/docker-compose.yml --env-file /srv/googletrans-test/.env up -d`).
4. Starts `googletrans-test` bound to `127.0.0.1:8081`.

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
