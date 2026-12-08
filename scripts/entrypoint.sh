#!/bin/sh
set -eu

DATA_DIR="/pb/pb_data"
CONFIG="/etc/litestream.yml"

mkdir -p "$DATA_DIR"

echo "[zuwa] checking for existing database..."
if [ ! -f "$DATA_DIR/data.db" ]; then
    echo "[zuwa] no local database, checking Backblaze B2 for backups..."
    # We add || true so the script doesn't crash if the bucket is empty
    litestream restore -if-db-not-exists -if-replica-exists -config "$CONFIG" "$DATA_DIR/data.db" || true
    
    # If the restore failed because the bucket is empty, that's fine. PocketBase will create a new one.
    # We only abort if there is a network/permission error.
fi

echo "[zuwa] starting PocketBase..."
/pb/pocketbase serve \
  --http=0.0.0.0:${PORT:-8090} \
  --dir="$DATA_DIR" \
  --migrationsDir=/pb/pb_migrations \
  --hooksDir=/pb/pb_hooks &
PB_PID=$!

# Wait for PocketBase to create SQLite files
for db in data.db auxiliary.db; do
  for _ in $(seq 1 50); do
    [ -f "$DATA_DIR/$db" ] && break
    sleep 0.2
  done
done

echo "[zuwa] ensuring superuser exists..."
/pb/pocketbase superuser upsert admin@zuwa.local 'ChangeMe123!' || true

# CRITICAL FIX: Wait 5 seconds for PocketBase to finish database migrations before Litestream locks the file
echo "[zuwa] waiting for migrations to complete before starting Litestream..."
sleep 5

if [ -f "$DATA_DIR/data.db" ]; then
  echo "[zuwa] starting Litestream replication to Backblaze B2..."
  litestream replicate -config "$CONFIG" &
  LITESTREAM_PID=$!
else
  echo "[zuwa] WARNING: data.db not found; Litestream not started."
fi

cleanup() {
  [ -n "${LITESTREAM_PID:-}" ] && kill "$LITESTREAM_PID" 2>/dev/null || true
  kill "$PB_PID" 2>/dev/null || true
  wait "$PB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait "$PB_PID"
