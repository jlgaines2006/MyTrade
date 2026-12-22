#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PIDS=()

cleanup() {
  echo ""
  echo "Stopping MyTrade services..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup INT TERM EXIT

echo "=============================================================="
echo "Building MyTrade Services and Frontend (Linux)"
echo "=============================================================="

echo "[1/4] Building user-service..."
(
  cd "$ROOT_DIR/backend/user-service"
  [ -d node_modules ] || npm install
  npm run build-user-service
)

echo "[2/4] Building price-update-service..."
(
  cd "$ROOT_DIR/backend/price-update-service"
  [ -d node_modules ] || npm install
  npm run build-price-update
)

echo "[3/4] Building trader-service..."
(
  cd "$ROOT_DIR/backend/trader-service"
  [ -d node_modules ] || npm install
  npm run build-trader-service
)

echo "[4/4] Building frontend..."
(
  cd "$ROOT_DIR/frontend"
  [ -d node_modules ] || npm install
  npm run build
)

echo "=============================================================="
echo "Starting MyTrade Services and Frontend"
echo "=============================================================="

(cd "$ROOT_DIR/backend/user-service" && npm run start-user-service) &
PIDS+=($!)

(cd "$ROOT_DIR/backend/price-update-service" && npm run start-price-update) &
PIDS+=($!)

sleep 2

(cd "$ROOT_DIR/backend/trader-service" && npm run start-trader-service) &
PIDS+=($!)

(cd "$ROOT_DIR/frontend" && npm run dev) &
PIDS+=($!)

sleep 4

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:5173" >/dev/null 2>&1 &
else
  echo "Open http://localhost:5173 in your browser."
fi

echo "All services running. Press Ctrl+C to stop."
wait
