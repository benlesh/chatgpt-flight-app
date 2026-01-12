#!/usr/bin/env tsx
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || '3000';

// Prepare environment variables for child processes
const childEnv = {
  ...process.env,
  PORT,
};

// Start the dev server
console.error('🚀 Starting MCP server in development mode...\n');
console.error('⏳ Waiting for server to start, then tunnel will begin...\n');

const serverProcess = spawn('pnpm', ['dev:server'], {
  stdio: 'inherit',
  shell: true,
  env: childEnv,
});

let tunnelProcess: ReturnType<typeof spawn> | null = null;

// Wait for server to be ready, then start tunnel
const waitScript = join(__dirname, 'wait-for-server.ts');
const waitProcess = spawn('tsx', [waitScript], {
  stdio: 'pipe',
  shell: true,
  env: childEnv,
});

waitProcess.on('exit', (code) => {
  if (code === 0) {
    startTunnel();
  } else {
    // Fallback: start tunnel after delay even if check failed
    console.error('⚠️  Server check failed, starting tunnel anyway...\n');
    setTimeout(startTunnel, 2000);
  }
});

waitProcess.stderr?.pipe(process.stderr);
waitProcess.stdout?.pipe(process.stdout);

function startTunnel() {
  if (tunnelProcess) return; // Already started
  
  console.error('\n🌐 Starting tunnel...\n');
  
  const tunnelScript = join(__dirname, 'start-tunnel.ts');
  tunnelProcess = spawn('tsx', [tunnelScript], {
    stdio: 'inherit',
    shell: true,
    env: childEnv,
  });

  tunnelProcess.on('exit', (tunnelCode) => {
    if (tunnelCode !== 0 && tunnelCode !== null) {
      console.error(`\nTunnel exited with code ${tunnelCode}`);
    }
  });
}

// Cleanup handlers
function cleanup() {
  if (tunnelProcess) {
    tunnelProcess.kill('SIGTERM');
  }
  if (waitProcess && !waitProcess.killed) {
    waitProcess.kill('SIGTERM');
  }
  serverProcess.kill('SIGTERM');
  process.exit(0);
}

serverProcess.on('error', (error) => {
  console.error('Failed to start dev server:', error.message);
  process.exit(1);
});

serverProcess.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`Dev server exited with code ${code}`);
    if (tunnelProcess) {
      tunnelProcess.kill('SIGTERM');
    }
    process.exit(code);
  }
});

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
