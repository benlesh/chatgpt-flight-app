#!/usr/bin/env tsx
import { spawn, execSync } from 'node:child_process';

const PORT = process.env.PORT || '3000';

interface TunnelInfo {
  name: string;
  command: string;
  available: boolean;
}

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

function detectTunnel(): TunnelInfo | null {
  const tunnels: TunnelInfo[] = [
    {
      name: 'ngrok',
      command: 'ngrok',
      available: checkCommand('ngrok'),
    },
    {
      name: 'cloudflared',
      command: 'cloudflared',
      available: checkCommand('cloudflared'),
    },
  ];

  for (const tunnel of tunnels) {
    if (tunnel.available) {
      return tunnel;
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

  console.error(`Starting ${tunnel.name} tunnel on port ${port}...`);
  console.error(`\n📋 Copy this URL for ChatGPT connector: https://<tunnel-url>/mcp\n`);

  const proc = spawn(tunnel.command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';

  proc.stdout?.on('data', (data: Buffer) => {
    const text = data.toString();
    output += text;
    process.stdout.write(text);

    // Try to extract URL from output
    const matches = text.match(urlPattern);
    if (matches && matches.length > 0) {
      const url = matches[0];
      console.error(`\n✅ Tunnel URL: ${url}`);
      console.error(`📋 ChatGPT Connector URL: ${url}/mcp\n`);
    }
  });

  proc.stderr?.on('data', (data: Buffer) => {
    const text = data.toString();
    output += text;
    process.stderr.write(text);

    // Try to extract URL from stderr (ngrok sometimes outputs here)
    const matches = text.match(urlPattern);
    if (matches && matches.length > 0) {
      const url = matches[0];
      console.error(`\n✅ Tunnel URL: ${url}`);
      console.error(`📋 ChatGPT Connector URL: ${url}/mcp\n`);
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

startTunnel(tunnel, PORT);
