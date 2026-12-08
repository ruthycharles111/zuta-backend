#!/bin/sh
set -eu

DATA_DIR="/pb/pb_data"
CONFIG="/etc/litestream.yml"

mkdir -p "$DATA_DIR"

# 1. HARD RESTORE: Block until the database is fully restored.
#    If the database already exists locally, this is a no-op.
echo "[zuwa] checking for existing database..."
if [ ! -f "$DATA_DIR/data.db" ]; then
    echo "[zuwa] no local database, restoring from IDrive E2 (this may take a moment)..."
    litestream restore -if-db-not-exists -if-replica-exists -config "$CONFIG" "$DATA_DIR/data.db"
    # If restore fails, we exit and do NOT start PocketBase with an empty database.
    if [ ! -f "$DATA_DIR/data.db" ]; then
        echo "[zuwa] CRITICAL: Restore failed and no local database exists. Aborting to prevent data loss."
        exit 1
    fi
    echo "[zuwa] restore complete."
else
    echo "[zuwa] local database exists, skipping restore."
fi

# 2. START POCKETBASE (only after the database is verified to exist)
echo "[zuwa] starting PocketBase..."
/pb/pocketbase serve \
  --http=0.0.0.0:${PORT:-8090} \
  --dir="$DATA_DIR" \
  --migrationsDir=/pb/pb_migrations \
  --hooksDir=/pb/pb_hooks &
PB_PID=$!

# 3. WAIT for PocketBase to be ready
sleep 3

# 4. START LITESTREAM REPLICATION (only after PocketBase is up)
echo "[zuwa] starting Litestream replication to IDrive E2..."
litestream replicate -config "$CONFIG" &
LITESTREAM_PID=$!

cleanup() {
  [ -n "${LITESTREAM_PID:-}" ] && kill "$LITESTREAM_PID" 2>/dev/null || true
  kill "$PB_PID" 2>/dev/null || true
  wait "$PB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait "$PB_PID"
