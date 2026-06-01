#!/bin/bash
cd /home/z/my-project

# Double fork to completely detach from the terminal
(sleep 1 && exec NODE_ENV=production bun .next/standalone/server.js >> /tmp/server.log 2>&1) &
disown
echo "Launched"
