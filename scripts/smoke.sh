#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
node dist/cli.js generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA | tee /tmp/pixkit-payload.txt
test "$(tr -d '\n' < /tmp/pixkit-payload.txt)" = "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D"
node dist/cli.js validate "$(cat /tmp/pixkit-payload.txt)"
node dist/cli.js parse "$(cat /tmp/pixkit-payload.txt)" >/tmp/pixkit-parse.json
node dist/cli.js qr "$(cat /tmp/pixkit-payload.txt)" --out /tmp/pixkit.svg
echo "smoke ok"
