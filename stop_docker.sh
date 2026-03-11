#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "==> Stopping partitioned-cookie lab containers..."
docker compose stop

echo ""
echo "==> Container state"
docker compose ps
