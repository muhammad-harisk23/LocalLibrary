#!/bin/bash
cd /home/z/my-project

# Copy static files for standalone
cp -r .next/static .next/standalone/.next/static 2>/dev/null
cp -r public .next/standalone/public 2>/dev/null

while true; do
  NODE_ENV=production PORT=3000 node .next/standalone/server.js 2>&1
  echo "[$(date)] Restarting..." >> /tmp/server.log
  sleep 2
done
