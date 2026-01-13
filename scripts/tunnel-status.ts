#!/usr/bin/env tsx
import { getTunnelStatus } from './tunnel-manager.js';

const PORT = process.env.PORT || '3000';

const status = getTunnelStatus(PORT);

if (status.running) {
  console.log('✅ Tunnel is running');
  if (status.processes.length > 0) {
    console.log('\nProcesses:');
    for (const proc of status.processes) {
      console.log(`  - ${proc.command} (PID ${proc.pid})`);
    }
  }
  
  if (status.savedUrl) {
    console.log(`\n📋 ChatGPT connector URL:`);
    console.log(`   ${status.savedUrl}/mcp\n`);
  } else {
    console.log('\n⚠️  Tunnel URL not saved. Check tunnel output for URL.\n');
  }
} else {
  console.log('❌ Tunnel is not running');
  if (status.savedUrl) {
    console.log(`\n📋 Last saved URL: ${status.savedUrl}/mcp`);
    console.log('   (Tunnel may have been restarted with a new URL)\n');
  } else {
    console.log('\n💡 Start tunnel with: pnpm dev:tunnel\n');
  }
}
