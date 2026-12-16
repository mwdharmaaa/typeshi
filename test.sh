#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# shellcheck source=scripts/resource-budget.sh
source "$ROOT/scripts/resource-budget.sh"

if ! command -v docker >/dev/null 2>&1; then
  echo "[x] docker is required to run the isolated test pipeline." >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "[x] Docker daemon is not reachable." >&2
  exit 1
fi

echo "============================================================"
echo " Typeshi Containerized Test Suite"
echo "============================================================"

echo "[*] Removing stale Typeshi test containers..."
docker ps -a --format '{{.Names}}' | grep -E '^typeshi-' | xargs -r docker rm -f >/dev/null 2>&1 || true

echo "[*] Building toolchain image (target: build)..."
docker build --target build -t typeshi-build .

echo "[*] Running typecheck and unit tests (isolated, no network)..."
docker run --rm --network none \
  --cpus "$CONTAINER_CPUS" --memory "${CONTAINER_MEM_MB}m" --memory-swap "${CONTAINER_MEM_MB}m" \
  --user "$(id -u):$(id -g)" -e HOME=/tmp \
  typeshi-build sh -c 'npm run typecheck && npm test'

echo "[*] Building Electron e2e image (target: test)..."
docker build --target test -t typeshi-test .

mkdir -p docs/preview/screenshots test-results

echo "[*] Running Playwright Electron e2e under Xvfb..."
docker run --rm --init --network none \
  --cpus "$CONTAINER_CPUS" --memory "${CONTAINER_MEM_MB}m" --memory-swap "${CONTAINER_MEM_MB}m" \
  --user "$(id -u):$(id -g)" -e HOME=/tmp \
  -e TYPESHI_DISABLE_SANDBOX=1 -e TYPESHI_DISABLE_GPU=1 \
  -v "$ROOT/docs/preview/screenshots:/app/docs/preview/screenshots" \
  -v "$ROOT/test-results:/app/test-results" \
  typeshi-test xvfb-run -a -s "-screen 0 1920x1080x24" npx playwright test

docker image prune -f >/dev/null 2>&1 || true
echo "[OK] All Typeshi checks passed."
