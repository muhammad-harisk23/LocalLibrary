#!/bin/bash
cd /home/z/my-project/.next/standalone
NODE_ENV=production PORT=3000 HOSTNAME="0.0.0.0" exec node server.js
