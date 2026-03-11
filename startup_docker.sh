#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "==> Starting partitioned-cookie lab containers..."
docker compose up -d

echo ""
echo "==> Running containers"
docker compose ps

echo ""
echo "Dashboard: https://dashboard.aaa.lab/lab.html"
