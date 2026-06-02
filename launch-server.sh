#!/bin/bash
cd /home/z/my-project/.next/standalone
fuser -k 3000/tcp 2>/dev/null
sleep 1
(sleep 1 && exec setsid env NODE_ENV=production PORT=3000 HOSTNAME="0.0.0.0" node server.js >> /tmp/server.log 2>&1) &
disown
echo "Launched Reading OS server on port 3000"
