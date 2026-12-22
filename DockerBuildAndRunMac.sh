#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=============================================================="
echo "Building and Starting MyTrade with Docker Compose (macOS)"
echo "=============================================================="

if ! docker info >/dev/null 2>&1; then
  echo "Docker does not appear to be running. Please start Docker Desktop and try again." >&2
  exit 1
fi

cd "$ROOT_DIR"
docker compose up --build -d

echo "Waiting for services to become ready..."
sleep 4
open "http://localhost:5173"

echo ""
echo "MyTrade is running in Docker:"
echo "  Frontend:             http://localhost:5173"
echo "  Price Update Service: http://localhost:9080"
echo "  Trader Service:       http://localhost:9081"
echo "  User Service:         http://localhost:9082"
echo "  MongoDB:              mongodb://localhost:27017/MyTrades"
echo ""
echo "To view logs:  docker compose logs -f"
echo "To stop:       docker compose down"
