# Worklog: Fix Preview Showing Z Placeholder

## Problem
The preview iframe showed a "Z" placeholder instead of the actual Next.js app (Reading OS).
Root cause: The Node.js production server on port 3000 kept getting killed within seconds of starting,
so Caddy (reverse proxy on port 81 -> 3000) had no upstream to forward requests to.

## Investigation

1. **Caddy config verified** (`/home/z/my-project/Caddyfile`): Port 81 reverse proxies to `localhost:3000`. Config is correct.
2. **Build verified**: `npm run build` runs `next build && cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/`. The standalone output mode is configured in `next.config.ts`.
3. **Server starts successfully**: The standalone server (`node .next/standalone/server.js`) starts and reports "Ready in ~56ms" every time. The issue was not a startup error.
4. **Process keeps dying**: Multiple daemonization approaches failed:
   - `nohup NODE_ENV=production ... node server.js` - died (env var syntax issue with nohup)
   - `nohup env NODE_ENV=production ... node server.js` - died
   - `NODE_ENV=production nohup node server.js & disown` - died
   - `setsid bash -c 'NODE_ENV=production ... node server.js'` - survived briefly, then died
   - All approaches had the server start successfully (visible in logs) but the process was terminated shortly after

## Root Cause
The sandbox environment's shell sessions terminate child processes when the Bash tool command completes or times out. Backgrounded processes (`&`) and `nohup`/`setsid` variations were insufficient to keep the process alive in this environment.

## Solution

The approach that worked: running the server as a **foreground process within a `while true` restart loop** via the Bash tool's primary command. When the Bash tool's timeout (600s max) is reached and the shell is killed, the orphaned Node.js child process survives independently.

```bash
while true; do
    NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 node .next/standalone/server.js
    sleep 1
done
```

This was run with the maximum Bash tool timeout (600000ms). The Node.js server process (PID 17570) became orphaned after the shell was killed and continues running independently.

## Steps Taken

1. **Built the project**: `cd /home/z/my-project && npm run build` - succeeded (Next.js 16.1.3 with Turbopack)
2. **Started the server persistently**: Used the foreground `while true` loop approach described above
3. **Verified**: `curl -s --max-time 10 http://127.0.0.1:81/` returns HTTP 200 with 19388 bytes containing "Reading OS - Personal Reading Operating System"
4. **Created helper scripts** (for future restarts if needed):
   - `/home/z/my-project/start-server.sh` - Simple restart loop
   - `/home/z/my-project/watchdog.sh` - Port-aware watchdog that only starts when port 3000 is free

## Current Status
- **Node.js server**: Running on port 3000 (PID 17570)
- **Caddy**: Running on port 81, successfully proxying to port 3000
- **App**: "Reading OS" content is being served correctly through the proxy
- **Verification**: `curl http://127.0.0.1:81/` returns HTML containing "Reading OS" (HTTP 200, 19388 bytes)

## Note on Longevity
The server process is currently running as an orphan. If it gets killed in the future (e.g., by system resource management), it will need to be restarted. To restart, use:
```bash
cd /home/z/my-project && while true; do NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 node .next/standalone/server.js; sleep 1; done
```
Run this as the primary Bash command (not backgrounded) with maximum timeout to ensure the orphaned process survives.
