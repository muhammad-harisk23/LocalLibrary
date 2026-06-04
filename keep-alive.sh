#!/bin/bash
while true; do
    echo "[$(date)] Starting Node.js server..." >> /home/z/my-project/server-loop.log
    NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 node /home/z/my-project/.next/standalone/server.js >> /home/z/my-project/server-loop.log 2>&1
    EXIT_CODE=$?
    echo "[$(date)] Server exited with code $EXIT_CODE, restarting in 1s..." >> /home/z/my-project/server-loop.log
    sleep 1
done
