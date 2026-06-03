const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const logFile = fs.openSync(path.join(__dirname, 'server.log'), 'a');
const server = spawn('node', [path.join(__dirname, '.next/standalone/server.js')], {
  env: { ...process.env, NODE_ENV: 'production', PORT: '3000' },
  detached: true,
  stdio: [ 'ignore', logFile, logFile ]
});
server.unref();

console.log('Server started with PID:', server.pid);
setTimeout(() => {
  try {
    process.kill(server.pid, 0);
    console.log('Server is running');
  } catch {
    console.log('Server died');
  }
}, 2000);
