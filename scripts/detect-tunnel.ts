#!/usr/bin/env tsx
import { execSync } from 'node:child_process';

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

const tunnel = detectTunnel();

if (tunnel) {
  console.log(JSON.stringify(tunnel));
  process.exit(0);
} else {
  console.error('No tunneling service found.');
  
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
