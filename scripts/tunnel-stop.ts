#!/usr/bin/env tsx
import { killTunnelProcesses, getTunnelStatus } from './tunnel-manager.js';

const PORT = process.env.PORT || '3000';

async function main() {
  const status = getTunnelStatus(PORT);

  if (!status.running) {
    console.log('❌ No tunnel is running');
    process.exit(0);
  }

  console.log('🛑 Stopping tunnel processes...');

  const killed = await killTunnelProcesses(PORT);

  if (killed) {
    console.log('✅ Tunnel processes stopped');
  } else {
    console.log('⚠️  No tunnel processes found to stop');
  }
}

main().catch((error) => {
  console.error('Error stopping tunnel:', error);
  process.exit(1);
});
