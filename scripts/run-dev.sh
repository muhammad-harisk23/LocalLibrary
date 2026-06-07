#!/bin/bash
# Auto-restarting dev server for production environments.
# Usage: ./scripts/run-dev.sh
while true; do
  echo "[$(date)] Starting dev server..."
  npx next dev -p 3000 2>&1
  echo "[$(date)] Server died, restarting in 2s..."
  sleep 2
done
