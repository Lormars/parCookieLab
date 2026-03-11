#!/usr/bin/env bash
# setup-host.sh
# Run on the researcher's HOST machine (not inside Docker).
# Adds DNS stub for *.aaa.lab and *.bbb.lab pointing to 127.0.0.1
# so the browser can reach the lab via the published ports.
set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
B='\033[1m'
NC='\033[0m' # No Color

echo -e "${B}==>${NC} ${YELLOW}This script modifies /etc/hosts to set up local DNS for the lab.${NC}"
echo -e "    It requires system privileges (sudo)."
echo ""

# Ensure sudo is available unless we are already root
if [ "$(id -u)" -ne 0 ] && ! command -v sudo > /dev/null; then
  echo -e "${RED}Error: 'sudo' is required but not installed. Please run as root.${NC}"
  exit 1
fi

SUDO="sudo"
if [ "$(id -u)" -eq 0 ]; then
  SUDO=""
fi

HOSTS_ENTRIES=(
  "127.0.0.1   xxx.aaa.lab"
  "127.0.0.1   zzz.aaa.lab"
  "127.0.0.1   embed.aaa.lab"
  "127.0.0.1   dashboard.aaa.lab"
  "127.0.0.1   aaa.lab"
  "127.0.0.1   xxx.bbb.lab"
  "127.0.0.1   attacker.bbb.lab"
  "127.0.0.1   embed.bbb.lab"
  "127.0.0.1   bbb.lab"
)

MARKER="# partitioned-cookie-lab"

echo -e "${B}==>${NC} Cleaning up old entries..."
# Remove stale entries
$SUDO sed -i "/$MARKER/d" /etc/hosts

echo -e "${B}==>${NC} Adding new ${GREEN}DNS entries${NC}..."
# Add fresh entries
{
  echo ""
  echo "$MARKER"
  for e in "${HOSTS_ENTRIES[@]}"; do
    echo "$e  $MARKER"
  done
} | $SUDO tee -a /etc/hosts > /dev/null

echo ""
echo -e "✅  ${GREEN}/etc/hosts updated successfully.${NC}"
echo ""
echo -e "👉  ${YELLOW}Next, start the lab using:${NC}"
echo -e "    ${B}bash start.sh${NC} (or ./start.sh)"
echo ""
