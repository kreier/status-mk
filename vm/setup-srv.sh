#!/usr/bin/env bash
set -euo pipefail

# Set up ghcr.io/kreier/googletrans-test under /srv/googletrans-test on the VM,
# matching the existing /srv/status per-container folder layout.
# Run on the VM from the cloned kreier/status-mk repo root:
#   sudo bash vm/setup-srv.sh

TARGET_DIR="/srv/googletrans-test"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Preparing ${TARGET_DIR} (leaving /srv/status untouched)"
mkdir -p "${TARGET_DIR}"
cp "${SCRIPT_DIR}/googletrans-test/docker-compose.yml" "${TARGET_DIR}/docker-compose.yml"

echo "==> Pulling ghcr.io/kreier/googletrans-test:latest"
docker compose -f "${TARGET_DIR}/docker-compose.yml" pull

echo "==> Inspecting exposed port for ghcr.io/kreier/googletrans-test:latest"
docker inspect --format='{{.Config.ExposedPorts}}' ghcr.io/kreier/googletrans-test:latest || true

if [ ! -f "${TARGET_DIR}/.env" ]; then
  cat > "${TARGET_DIR}/.env" <<'EOF'
# Adjust if ghcr.io/kreier/googletrans-test:latest exposes a port other than 8080
GOOGLETRANS_HOST_PORT=8081
GOOGLETRANS_CONTAINER_PORT=8080
EOF
  echo "==> Created ${TARGET_DIR}/.env (verify GOOGLETRANS_CONTAINER_PORT matches ExposedPorts above)"
fi

echo "==> Starting googletrans-test from ${TARGET_DIR}"
docker compose -f "${TARGET_DIR}/docker-compose.yml" --env-file "${TARGET_DIR}/.env" up -d
docker compose -f "${TARGET_DIR}/docker-compose.yml" ps

echo "==> Next: update /etc/caddy/Caddyfile from ${SCRIPT_DIR}/Caddyfile, then run:"
echo "    sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy"
