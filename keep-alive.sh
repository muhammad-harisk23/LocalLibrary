#!/bin/bash
# Keep-alive server wrapper for Reading OS
# Starts the standalone Next.js server and restarts it if it crashes

cd /home/z/my-project

# Copy static files if needed
if [ ! -d ".next/standalone/.next/static" ]; then
  cp -r .next/static .next/standalone/.next/static 2>/dev/null
fi
if [ ! -d ".next/standalone/public" ]; then
  cp -r public .next/standalone/public 2>/dev/null
fi

while true; do
  PORT=3000 node .next/standalone/server.js >> /tmp/server.log 2>&1
  EXIT_CODE=$?
  echo "[$(date)] Server exited with code $EXIT_CODE, restarting in 2s..." >> /tmp/server.log
  sleep 2
done
