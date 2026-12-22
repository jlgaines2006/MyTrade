#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to run unit tests. Please install Node.js v20+ and try again." >&2
  exit 1
fi

echo "=============================================================="
echo "Running MyTrade Unit Tests (macOS)"
echo "=============================================================="

cd "$ROOT_DIR"
node backend/test/unit/run-tests.mjs
