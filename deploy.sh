#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "docker daemon is not reachable" >&2
  exit 1
fi

HOST_CORES="$(nproc)"
LIMIT_CORES=$(( HOST_CORES / 2 ))
if [ "$LIMIT_CORES" -lt 1 ]; then LIMIT_CORES=1; fi
LIMIT_MEMORY="$(awk '/MemTotal/ { printf "%.1fg", ($2 / 1024 / 1024) * 0.5 }' /proc/meminfo)"

export TYPEALONG_CPUS="${LIMIT_CORES}"
export TYPEALONG_MEMORY="${LIMIT_MEMORY}"

echo "host: ${HOST_CORES} cores, container cap: ${TYPEALONG_CPUS} cpus / ${TYPEALONG_MEMORY}"

mkdir -p workspace

docker compose build
docker compose up -d --remove-orphans

status=""
for _ in $(seq 1 60); do
  status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' typealong 2>/dev/null || echo missing)"

  if [ "$status" = "healthy" ]; then
    break
  fi

  if [ "$status" = "exited" ] || [ "$status" = "dead" ]; then
    echo "typealong exited during startup" >&2
    docker compose logs --tail 60 typealong >&2
    exit 1
  fi

  sleep 2
done

if [ "$status" != "healthy" ]; then
  echo "typealong did not become healthy (last status: ${status})" >&2
  docker compose logs --tail 60 typealong >&2
  exit 1
fi

docker image prune -f >/dev/null

echo "typealong is live on http://127.0.0.1:8787"
