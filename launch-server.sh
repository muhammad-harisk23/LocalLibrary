#!/bin/bash
cd /home/z/my-project

# Kill any existing server on port 3000
fuser -k 3000/tcp 2>/dev/null
sleep 1

# Double fork to completely detach from the terminal
(sleep 1 && NODE_ENV=production exec node .next/standalone/server.js >> /tmp/server.log 2>&1) &
disown
echo "Launched"
