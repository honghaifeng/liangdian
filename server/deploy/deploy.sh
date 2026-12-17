#!/usr/bin/env bash
set -euo pipefail

HOST="root@8.136.210.179"
KEY="$HOME/.ssh/cloud_seat_ed25519"
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="/opt/liangdian-api"
PAGE_DEST="/opt/liangdian-page"

ssh -i "$KEY" "$HOST" "mkdir -p $DEST/var $PAGE_DEST"
rsync -az --delete \
  --exclude 'var/' --exclude '.venv/' --exclude '.env' --exclude 'certs/' --exclude '__pycache__/' \
  -e "ssh -i $KEY" "$SRC/" "$HOST:$DEST/"

# 路线详情网页服务（/r/{id}，纯标准库，读同一份 SQLite）
rsync -az --delete -e "ssh -i $KEY" "$SRC/page/" "$HOST:$PAGE_DEST/"
rsync -az -e "ssh -i $KEY" "$SRC/deploy/liangdian-api.service" "$HOST:/etc/systemd/system/liangdian-api.service"
rsync -az -e "ssh -i $KEY" "$SRC/deploy/liangdian-page.service" "$HOST:/etc/systemd/system/liangdian-page.service"

ssh -i "$KEY" "$HOST" bash -s <<'REMOTE'
set -euo pipefail
cd /opt/liangdian-api
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
systemctl daemon-reload
systemctl enable liangdian-api liangdian-page >/dev/null 2>&1 || true
systemctl restart liangdian-api
systemctl restart liangdian-page
sleep 1
curl -fsS http://127.0.0.1:8781/api/health
curl -fsS http://127.0.0.1:8790/health
REMOTE
