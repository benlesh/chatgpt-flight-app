import { build } from 'esbuild';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');
// Use absolute path for entry point to ensure proper module resolution
const componentEntry = join(projectRoot, 'src', 'mcp-server', 'components', 'flight-map.tsx');
const outputDir = join(projectRoot, 'dist', 'components');
const outputFile = join(outputDir, 'flight-map.js');

// Ensure output directory exists
mkdirSync(outputDir, { recursive: true });

async function buildComponent() {
  try {
    await build({
      entryPoints: [componentEntry],
      bundle: true,
      outfile: outputFile,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      // Bundle all dependencies - esbuild will resolve and bundle React, ReactDOM, react-leaflet, and leaflet
      // With bundle: true and no external declarations, all npm packages will be bundled into the IIFE
      // This creates a self-contained bundle that works in the browser
      // Set absWorkingDir to project root so esbuild can find node_modules
      absWorkingDir: projectRoot,
      define: {
        'process.env.NODE_ENV': '"production"',
      },
      minify: false, // Keep readable for debugging
      sourcemap: false,
      loader: {
        '.png': 'dataurl',
        '.svg': 'dataurl',
        '.css': 'empty', // Ignore CSS imports since CSS is loaded via CDN in HTML wrapper
      },
    });
    
    console.error('Component built successfully:', outputFile);
  } catch (error) {
    console.error('Error building component:', error);
    process.exit(1);
  }
}

buildComponent();
