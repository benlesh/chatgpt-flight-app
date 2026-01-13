#!/usr/bin/env tsx
import { spawn, execSync } from 'node:child_process';
import {
  detectTunnel,
  isTunnelRunning,
  readTunnelUrl,
  writeTunnelUrl,
  getTunnelStatus,
  type TunnelInfo,
} from './tunnel-manager.js';

function validatePort(port: string): string {
  const portNum = parseInt(port, 10);
  if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
    throw new Error(`Invalid port: ${port}. Must be a number between 1 and 65535.`);
  }
  return String(portNum);
}

const PORT = validatePort(process.env.PORT || '3000');

interface PackageManager {
  name: string;
  available: boolean;
  installCommands: {
    ngrok: string;
    cloudflared: string;
  };
}

function checkCommand(command: string): boolean {
  try {
    execSync(`which ${command}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function detectPackageManager(): PackageManager | null {
  const managers: PackageManager[] = [
    {
      name: 'brew',
      available: checkCommand('brew'),
      installCommands: {
        ngrok: 'brew install ngrok/ngrok/ngrok',
        cloudflared: 'brew install cloudflare/cloudflare/cloudflared',
      },
    },
    {
      name: 'apt-get',
      available: checkCommand('apt-get'),
      installCommands: {
        ngrok: 'curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list && sudo apt update && sudo apt install ngrok',
        cloudflared: 'curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -o /tmp/cloudflared.deb && sudo dpkg -i /tmp/cloudflared.deb',
      },
    },
  ];

  for (const manager of managers) {
    if (manager.available) {
      return manager;
    }
  }

  return null;
}

function startTunnel(tunnel: TunnelInfo, port: string): void {
  let args: string[];
  let urlPattern: RegExp;

  if (tunnel.name === 'ngrok') {
    args = ['http', port];
    urlPattern = /https:\/\/[\w-]+\.ngrok(-free)?\.app/g;
  } else {
    // cloudflared
    args = ['tunnel', '--url', `http://localhost:${port}`];
    urlPattern = /https:\/\/[\w-]+\.trycloudflare\.com/g;
  }

  console.error(`Starting ${tunnel.name} tunnel on port ${port}...\n`);

  const proc = spawn(tunnel.command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  let urlDisplayed = false;

  const displayUrl = (url: string) => {
    if (urlDisplayed) return;
    urlDisplayed = true;
    writeTunnelUrl(url);
    const connectorUrl = `${url}/mcp`;
    
    console.error('\n' + '='.repeat(80));
    console.error('🚀 TUNNEL IS READY!');
    console.error('='.repeat(80));
    console.error('\n📋 Copy this URL for ChatGPT connector:\n');
    console.error(`   ${connectorUrl}\n`);
    console.error('='.repeat(80) + '\n');
  };

  proc.stdout?.on('data', (data: Buffer) => {
    const text = data.toString();
    output += text;
    process.stdout.write(text);

    // Try to extract URL from output
    const matches = text.match(urlPattern);
    if (matches && matches.length > 0) {
      displayUrl(matches[0]);
    }
  });

  proc.stderr?.on('data', (data: Buffer) => {
    const text = data.toString();
    output += text;
    process.stderr.write(text);

    // Try to extract URL from stderr (cloudflared/ngrok sometimes outputs here)
    const matches = text.match(urlPattern);
    if (matches && matches.length > 0) {
      displayUrl(matches[0]);
    }
  });

  proc.on('error', (error) => {
    console.error(`Failed to start ${tunnel.name}:`, error.message);
    process.exit(1);
  });

  proc.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`${tunnel.name} exited with code ${code}`);
      process.exit(code);
    }
  });

  // Handle cleanup
  process.on('SIGINT', () => {
    proc.kill('SIGINT');
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    proc.kill('SIGTERM');
    process.exit(0);
  });
}

// Check if tunnel is already running
if (isTunnelRunning(PORT)) {
  const status = getTunnelStatus(PORT);
  const savedUrl = status.savedUrl;
  
  console.error('✅ Tunnel is already running!');
  if (status.processes.length > 0) {
    console.error(`   Process(es): ${status.processes.map(p => `${p.command} (PID ${p.pid})`).join(', ')}`);
  }
  
  if (savedUrl) {
    const connectorUrl = `${savedUrl}/mcp`;
    console.error('\n📋 ChatGPT connector URL:\n');
    console.error(`   ${connectorUrl}\n`);
  } else {
    console.error('\n⚠️  Tunnel URL not saved. Waiting for tunnel to output URL...');
    console.error('   (You may need to check the tunnel output manually)\n');
  }
  
  // Keep this process alive to maintain tunnel connection
  process.on('SIGINT', () => {
    console.error('\n\n⚠️  Tunnel is still running. Use "pnpm tunnel:stop" to stop it.\n');
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    process.exit(0);
  });
  
  // Keep process alive
  setInterval(() => {}, 1000);
} else {
  const tunnel = detectTunnel();

  if (!tunnel) {
    console.error('❌ No tunneling service found.');
    
    const pkgManager = detectPackageManager();
    
    if (pkgManager) {
      console.error(`\n📦 Detected package manager: ${pkgManager.name}`);
      console.error('\nInstall a tunneling service using one of these commands:\n');
      console.error('  ngrok:');
      console.error(`    ${pkgManager.installCommands.ngrok}\n`);
      console.error('  cloudflared:');
      console.error(`    ${pkgManager.installCommands.cloudflared}\n`);
    } else {
      console.error('\nPlease install one of the following:');
      console.error('  • ngrok: https://ngrok.com/download');
      console.error('  • cloudflared: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/');
    }
    
    process.exit(1);
  }

  // Check for saved URL and display it
  const savedUrl = readTunnelUrl();
  if (savedUrl) {
    console.error('📋 Previous tunnel URL found:');
    console.error(`   ${savedUrl}/mcp\n`);
    console.error('Starting new tunnel...\n');
  }

  startTunnel(tunnel, PORT);
}
