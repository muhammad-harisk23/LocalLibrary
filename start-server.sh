#!/bin/bash
cd /home/z/my-project
while true; do
  NODE_ENV=production bun .next/standalone/server.js 2>&1
  echo "Server crashed, restarting in 1s..." >> /tmp/server.log
  sleep 1
done
