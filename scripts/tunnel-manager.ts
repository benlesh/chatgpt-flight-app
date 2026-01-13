#!/usr/bin/env tsx
import { execSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TUNNEL_URL_FILE = '.tunnel-url';
const PORT = process.env.PORT || '3000';

interface TunnelInfo {
  name: string;
  command: string;
  available: boolean;
}

interface TunnelProcess {
  pid: number;
  command: string;
  port: string;
}

export function getTunnelUrlFilePath(): string {
  return join(process.cwd(), TUNNEL_URL_FILE);
}

export function readTunnelUrl(): string | null {
  const filePath = getTunnelUrlFilePath();
  if (!existsSync(filePath)) {
    return null;
  }
  try {
    return readFileSync(filePath, 'utf-8').trim();
  } catch {
    return null;
  }
}

export function writeTunnelUrl(url: string): void {
  const filePath = getTunnelUrlFilePath();
  writeFileSync(filePath, url, 'utf-8');
}

export function checkCommand(command: string): boolean {
  try {
    execSync(`which ${command}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function detectTunnel(): TunnelInfo | null {
  const tunnels: TunnelInfo[] = [
    {
      name: 'cloudflared',
      command: 'cloudflared',
      available: checkCommand('cloudflared'),
    },
    {
      name: 'ngrok',
      command: 'ngrok',
      available: checkCommand('ngrok'),
    },
  ];

  for (const tunnel of tunnels) {
    if (tunnel.available) {
      return tunnel;
    }
  }

  return null;
}

function validatePort(port: string): number {
  const portNum = parseInt(port, 10);
  if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
    throw new Error(`Invalid port: ${port}. Must be a number between 1 and 65535.`);
  }
  return portNum;
}

export function findRunningTunnelProcesses(port: string): TunnelProcess[] {
  const processes: TunnelProcess[] = [];
  
  // Validate and sanitize port to prevent command injection
  const portNum = validatePort(port);
  const sanitizedPort = String(portNum);
  
  try {
    // Check for cloudflared processes tunneling to this port
    // Use sanitized port in regex pattern to prevent injection
    const cloudflaredOutput = execSync(
      `ps aux | grep -E "cloudflared.*tunnel.*${sanitizedPort}|cloudflared.*--url.*localhost:${sanitizedPort}" | grep -v grep`,
      { encoding: 'utf-8', stdio: 'pipe' }
    ).trim();
    
    if (cloudflaredOutput) {
      const lines = cloudflaredOutput.split('\n').filter(line => line.trim());
      for (const line of lines) {
        const match = line.match(/^\S+\s+(\d+)/);
        if (match) {
          processes.push({
            pid: parseInt(match[1], 10),
            command: 'cloudflared',
            port: sanitizedPort,
          });
        }
      }
    }
  } catch {
    // No cloudflared processes found or error checking
  }

  try {
    // Check for ngrok processes tunneling to this port
    // Use sanitized port in regex pattern to prevent injection
    const ngrokOutput = execSync(
      `ps aux | grep -E "ngrok.*http.*${sanitizedPort}" | grep -v grep`,
      { encoding: 'utf-8', stdio: 'pipe' }
    ).trim();
    
    if (ngrokOutput) {
      const lines = ngrokOutput.split('\n').filter(line => line.trim());
      for (const line of lines) {
        const match = line.match(/^\S+\s+(\d+)/);
        if (match) {
          processes.push({
            pid: parseInt(match[1], 10),
            command: 'ngrok',
            port: sanitizedPort,
          });
        }
      }
    }
  } catch {
    // No ngrok processes found or error checking
  }

  return processes;
}

export function isTunnelRunning(port: string): boolean {
  const processes = findRunningTunnelProcesses(port);
  return processes.length > 0;
}

export function getTunnelStatus(port: string): {
  running: boolean;
  processes: TunnelProcess[];
  savedUrl: string | null;
} {
  const processes = findRunningTunnelProcesses(port);
  const savedUrl = readTunnelUrl();
  
  return {
    running: processes.length > 0,
    processes,
    savedUrl,
  };
}

export async function killTunnelProcesses(port: string): Promise<boolean> {
  const processes = findRunningTunnelProcesses(port);
  
  if (processes.length === 0) {
    return false;
  }

  // Send SIGTERM to all processes
  for (const proc of processes) {
    try {
      process.kill(proc.pid, 'SIGTERM');
    } catch {
      // Process may have already exited
    }
  }

  // Wait for processes to terminate gracefully
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Check if any processes are still running and force kill them
  const remaining = findRunningTunnelProcesses(port);
  for (const proc of remaining) {
    try {
      process.kill(proc.pid, 'SIGKILL');
    } catch {
      // Ignore errors - process may have already exited
    }
  }

  // Wait a bit more to ensure SIGKILL takes effect
  await new Promise((resolve) => setTimeout(resolve, 500));

  return true;
}
