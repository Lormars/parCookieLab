#!/usr/bin/env bash
# start.sh – one-shot lab startup
set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
B='\033[1m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo -e "${B}==>${NC} ${YELLOW}Checking lab requirements...${NC}"

# 1. Ensure certs exist
if [ ! -f certs/aaa.lab.crt ]; then
  echo -e "${B}==>${NC} Generating TLS certificates..."
  bash gen-certs.sh
else
  echo -e "✅ TLS certificates found."
fi

# 2. Check if host has been set up (optional check based on /etc/hosts)
if ! grep -q "partitioned-cookie-lab" /etc/hosts 2>/dev/null; then
  echo -e "${YELLOW}Warning: DNS entries not found in /etc/hosts.${NC}"
  echo -e "You may need to run: ${B}bash setup-host.sh${NC}"
  sleep 2
else
  echo -e "✅ DNS entries found in /etc/hosts."
fi

# 3. Start containers
echo -e "${B}==>${NC} ${YELLOW}Starting Docker containers (building if needed)...${NC}"
docker compose up --build -d

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗"
echo -e "║   Partitioned Cookie Lab is running!                         ║"
echo -e "╠══════════════════════════════════════════════════════════════╣"
echo -e "║  Dashboard:   https://dashboard.aaa.lab/lab.html             ║"
echo -e "║  Setter:      https://xxx.aaa.lab/set-cookie                 ║"
echo -e "║  Sibling:     https://zzz.aaa.lab/echo-cookies               ║"
echo -e "║  Cross-site:  https://xxx.bbb.lab/echo-cookies               ║"
echo -e "╠══════════════════════════════════════════════════════════════╣"
echo -e "║  TIP: Import certs/lab-ca-bundle.crt into your browser       ║"
echo -e "║  OR launch Chrome with:                                      ║"
echo -e "║    chromium --ignore-certificate-errors \\                    ║"
echo -e "║      --user-data-dir=/tmp/lab-profile \\                      ║"
echo -e "║      https://dashboard.aaa.lab/lab.html                      ║"
echo -e "╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""
