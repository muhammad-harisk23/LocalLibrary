#!/bin/bash
export NODE_ENV=production
export PORT=3000
export HOSTNAME=0.0.0.0
cd /home/z/my-project
while true; do
    node .next/standalone/server.js >> /home/z/my-project/server.log 2>&1
    echo "[$(date)] Server exited, restarting in 2s..." >> /home/z/my-project/server.log
    sleep 2
done
