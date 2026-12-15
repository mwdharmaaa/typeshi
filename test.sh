#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi

HOST_CORES="$(nproc)"
LIMIT_CORES=$(( HOST_CORES / 2 ))
if [ "$LIMIT_CORES" -lt 1 ]; then LIMIT_CORES=1; fi
LIMIT_MEMORY="$(awk '/MemTotal/ { printf "%.1fg", ($2 / 1024 / 1024) * 0.5 }' /proc/meminfo)"

echo "host: ${HOST_CORES} cores, container cap: ${LIMIT_CORES} cpus / ${LIMIT_MEMORY}"

echo "== typecheck and unit tests (isolated, no network)"
docker build --target build -t typealong-test .
docker run --rm --network none --cpus "${LIMIT_CORES}" --memory "${LIMIT_MEMORY}" \
  typealong-test sh -c 'node --test tests/*.test.ts'

echo "== production image"
docker build -t typealong:local .

E2E_PORT="${E2E_PORT:-8790}"
E2E_WORKSPACE="$(mktemp -d /tmp/opencode/typealong-e2e.XXXXXX)"
cp -R e2e/workspace/. "${E2E_WORKSPACE}/"

cleanup() {
  docker rm -f typealong-e2e >/dev/null 2>&1 || true
  rm -rf "${E2E_WORKSPACE}"
}
trap cleanup EXIT

docker run -d --name typealong-e2e --init \
  --cpus "${LIMIT_CORES}" --memory "${LIMIT_MEMORY}" \
  --security-opt no-new-privileges:true --cap-drop ALL \
  -p "127.0.0.1:${E2E_PORT}:8787" \
  -e WORKSPACE_DIR=/app/workspace \
  -v "${E2E_WORKSPACE}:/app/workspace" \
  typealong:local >/dev/null

echo "== waiting for the e2e container"
status=""
for _ in $(seq 1 40); do
  status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' typealong-e2e 2>/dev/null || echo missing)"
  if [ "$status" = "healthy" ]; then break; fi
  if [ "$status" = "exited" ] || [ "$status" = "dead" ]; then
    docker logs --tail 40 typealong-e2e >&2
    exit 1
  fi
  sleep 1
done

if [ "$status" != "healthy" ]; then
  echo "e2e container did not become healthy (last status: ${status})" >&2
  docker logs --tail 40 typealong-e2e >&2
  exit 1
fi

echo "== playwright end to end"
E2E_BASE_URL="http://127.0.0.1:${E2E_PORT}" npx playwright test

docker image prune -f >/dev/null
echo "all checks passed"
