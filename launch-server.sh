#!/bin/bash
cd /home/z/my-project/.next/standalone

# Kill any existing server on port 3000
fuser -k 3000/tcp 2>/dev/null
sleep 1

# Use setsid to create new session + double fork to fully detach
(sleep 1 && exec setsid env NODE_ENV=production node server.js >> /tmp/server.log 2>&1) &
disown
echo "Launched"
