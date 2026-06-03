#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date)] Starting dev server..."
  npx next dev -p 3000 2>&1
  echo "[$(date)] Server died, restarting in 2s..."
  sleep 2
done
