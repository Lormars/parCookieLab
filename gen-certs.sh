#!/usr/bin/env bash
# Generates self-signed wildcard certs for *.aaa.lab and *.bbb.lab
# Run once before `docker compose up`
set -e

CERTS_DIR="$(cd "$(dirname "$0")" && pwd)/certs"
mkdir -p "$CERTS_DIR"

gen_cert() {
  local DOMAIN="$1"           # e.g. aaa.lab
  local WILDCARD="*.$DOMAIN"  # e.g. *.aaa.lab

  echo "==> Generating cert for $WILDCARD (and $DOMAIN)"

  openssl req -x509 -nodes -newkey rsa:2048 \
    -keyout "$CERTS_DIR/$DOMAIN.key" \
    -out    "$CERTS_DIR/$DOMAIN.crt" \
    -days 3650 \
    -subj "/CN=$WILDCARD" \
    -addext "subjectAltName=DNS:$DOMAIN,DNS:$WILDCARD"
}

gen_cert aaa.lab
gen_cert bbb.lab

# Build a combined CA bundle researchers can import into their browser
cat "$CERTS_DIR/aaa.lab.crt" "$CERTS_DIR/bbb.lab.crt" > "$CERTS_DIR/lab-ca-bundle.crt"

echo ""
echo "✅  Certs written to $CERTS_DIR"
echo ""
echo "👉  To trust these in Chrome/Firefox, import  certs/lab-ca-bundle.crt"
echo "    OR launch Chrome with --ignore-certificate-errors"
echo "    OR run:  chromium --ignore-certificate-errors --user-data-dir=/tmp/lab-profile https://xxx.aaa.lab"
