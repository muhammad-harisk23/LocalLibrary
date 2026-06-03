#!/bin/bash
cd /home/z/my-project
while true; do
    # Check if port 3000 is already in use
    if ss -tlnp 2>/dev/null | grep -q ':3000 '; then
        # Server is running, sleep and check again
        sleep 5
        continue
    fi
    # Port is free, start the server
    echo "[$(date)] Starting server..." >> /home/z/my-project/server.log
    NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 node .next/standalone/server.js >> /home/z/my-project/server.log 2>&1
    echo "[$(date)] Server exited, waiting before restart..." >> /home/z/my-project/server.log
    sleep 2
done
