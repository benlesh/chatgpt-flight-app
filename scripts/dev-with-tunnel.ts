#!/usr/bin/env tsx
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  isTunnelRunning,
  getTunnelStatus,
  readTunnelUrl,
} from './tunnel-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || '3000';

// Prepare environment variables for child processes
const childEnv = {
  ...process.env,
  PORT,
};

// Check tunnel status before starting
const tunnelStatus = (() => {
  try {
    return getTunnelStatus(PORT);
  } catch (error) {
    console.error('Error getting tunnel status:', error);
    return { running: false, processes: [], savedUrl: null };
  }
})();
const tunnelRunning = tunnelStatus.running;
const savedUrl = tunnelStatus.savedUrl;

if (tunnelRunning) {
  console.error('✅ Tunnel is already running!');
  if (tunnelStatus.processes.length > 0) {
    console.error(`   Process(es): ${tunnelStatus.processes.map(p => `${p.command} (PID ${p.pid})`).join(', ')}`);
  }
  if (savedUrl) {
    console.error(`\n📋 ChatGPT connector URL: ${savedUrl}/mcp\n`);
  }
  console.error('🚀 Starting MCP server in development mode...\n');
} else {
  console.error('🚀 Starting MCP server in development mode...\n');
  console.error('⏳ Waiting for server to start, then tunnel will begin...\n');
}

// Build the component first
console.error('📦 Building React component...\n');
const buildProcess = spawn('pnpm', ['build:component'], {
  stdio: 'inherit',
  shell: true,
  env: childEnv,
});

buildProcess.on('exit', (buildCode) => {
  if (buildCode !== 0 && buildCode !== null) {
    console.error('⚠️  Component build failed, but continuing...\n');
  } else {
    console.error('✅ Component built successfully\n');
  }
  
  // Start the dev server after build completes
  startServer();
});

function startServer() {
  // Start the dev server
  const proc = spawn('pnpm', ['dev:server'], {
    stdio: 'inherit',
    shell: true,
    env: childEnv,
  });
  
  setupServerHandlers(proc);
  setupTunnel();
}

let serverProcess: ReturnType<typeof spawn> | null = null;
let tunnelProcess: ReturnType<typeof spawn> | null = null;
let waitProcess: ReturnType<typeof spawn> | null = null;

function setupServerHandlers(proc: ReturnType<typeof spawn>) {
  serverProcess = proc;
  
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
}

function setupTunnel() {
  // Wait for server to be ready, then start tunnel (if not already running)
  const waitScript = join(__dirname, 'wait-for-server.ts');
  waitProcess = spawn('tsx', [waitScript], {
    stdio: 'pipe',
    shell: true,
    env: childEnv,
  });

  waitProcess.on('exit', (code) => {
    if (code === 0) {
      if (!tunnelRunning) {
        startTunnel();
      } else {
        console.error('\n✅ Server is ready. Tunnel is already running.\n');
      }
    } else {
      // Fallback: start tunnel after delay even if check failed
      if (!tunnelRunning) {
        console.error('⚠️  Server check failed, starting tunnel anyway...\n');
        setTimeout(startTunnel, 2000);
      }
    }
  });

  waitProcess.stderr?.pipe(process.stderr);
  waitProcess.stdout?.pipe(process.stdout);
}

function startTunnel() {
  if (tunnelProcess) return; // Already started
  if (isTunnelRunning(PORT)) {
    // Tunnel already running, don't start another
    const url = readTunnelUrl();
    if (url) {
      console.error(`\n✅ Tunnel already running: ${url}/mcp\n`);
    }
    return;
  }
  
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
  // Only kill tunnel if we started it (not if it was already running)
  if (tunnelProcess && !tunnelRunning) {
    tunnelProcess.kill('SIGTERM');
  }
  if (waitProcess && !waitProcess.killed) {
    waitProcess.kill('SIGTERM');
  }
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill('SIGTERM');
  }
  
  if (tunnelRunning) {
    console.error('\n⚠️  Tunnel is still running. Use "pnpm tunnel:stop" to stop it.\n');
  }
  
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
