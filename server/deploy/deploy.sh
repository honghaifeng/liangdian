#!/usr/bin/env bash
set -euo pipefail

HOST="root@8.136.210.179"
KEY="$HOME/.ssh/cloud_seat_ed25519"
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="/opt/liangdian-api"

ssh -i "$KEY" "$HOST" "mkdir -p $DEST/var"
rsync -az --delete \
  --exclude 'var/' --exclude '.venv/' --exclude '.env' --exclude 'certs/' --exclude '__pycache__/' \
  -e "ssh -i $KEY" "$SRC/" "$HOST:$DEST/"

ssh -i "$KEY" "$HOST" bash -s <<'REMOTE'
set -euo pipefail
cd /opt/liangdian-api
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
systemctl restart liangdian-api
sleep 1
curl -fsS http://127.0.0.1:8781/api/health
REMOTE
