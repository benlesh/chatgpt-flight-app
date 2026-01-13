#!/usr/bin/env tsx
import { request } from 'node:http';

function waitForServer(port: number, timeout: number = 30000): Promise<void> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const checkServer = () => {
      const req = request(
        {
          hostname: 'localhost',
          port,
          path: '/mcp',
          method: 'HEAD',
          timeout: 1000,
        },
        (res) => {
          // Verify we got a valid HTTP response with a status code
          // Any HTTP status code (2xx, 3xx, 4xx, 5xx) means the server is running and responding
          // Connection errors are handled separately in the 'error' handler
          if (res && typeof res.statusCode === 'number' && res.statusCode >= 100) {
            // Server is ready - we got a valid HTTP response
            resolve();
          } else {
            // Invalid response, retry
            if (Date.now() - startTime > timeout) {
              reject(new Error(`Server did not start within ${timeout}ms`));
            } else {
              setTimeout(checkServer, 500);
            }
          }
        }
      );

      req.on('error', (error) => {
        // Connection errors (ECONNREFUSED, etc.) mean server is not ready
        if (Date.now() - startTime > timeout) {
          reject(new Error(`Server did not start within ${timeout}ms: ${error.message}`));
        } else {
          setTimeout(checkServer, 500);
        }
      });

      req.on('timeout', () => {
        req.destroy();
        if (Date.now() - startTime > timeout) {
          reject(new Error(`Server did not start within ${timeout}ms`));
        } else {
          setTimeout(checkServer, 500);
        }
      });

      req.end();
    };

    checkServer();
  });
}

function validatePort(port: string): number {
  const portNum = parseInt(port, 10);
  if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
    throw new Error(`Invalid port: ${port}. Must be a number between 1 and 65535.`);
  }
  return portNum;
}

const port = validatePort(process.env.PORT || '3000');
const timeout = parseInt(process.env.TIMEOUT || '30000', 10);

waitForServer(port, timeout)
  .then(() => {
    console.error(`✅ Server is ready on port ${port}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error(`❌ ${error.message}`);
    process.exit(1);
  });
