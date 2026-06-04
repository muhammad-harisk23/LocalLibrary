#!/bin/bash
cd /home/z/my-project/.next/standalone
while true; do
  NODE_ENV=production PORT=3000 HOSTNAME="0.0.0.0" node server.js 2>&1
  echo "Server crashed, restarting in 3s..."
  sleep 3
done
