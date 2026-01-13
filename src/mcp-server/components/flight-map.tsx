import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FlightMap } from './FlightMap.js';

interface Flight {
  lat: number;
  lon: number;
  callsign: string;
  altitude: string;
  velocity: string;
  originCountry: string;
}

interface WindowWithOpenAI extends Window {
  openai?: {
    toolOutput?: {
      flights?: Flight[];
    };
  };
}

function init() {
  const container = document.getElementById('root');
  if (!container) {
    console.error('Root container not found');
    return;
  }

  const root = createRoot(container);

  function render() {
    const windowWithOpenAI = window as WindowWithOpenAI;
    const flights = windowWithOpenAI.openai?.toolOutput?.flights || [];
    
    root.render(
      <StrictMode>
        <FlightMap flights={flights} />
      </StrictMode>
    );
  }

  // Check if OpenAI context is available immediately
  const windowWithOpenAI = window as WindowWithOpenAI;
  if (windowWithOpenAI.openai?.toolOutput) {
    render();
  } else {
    // Wait for OpenAI context to be ready
    const checkInterval = setInterval(() => {
      if (windowWithOpenAI.openai?.toolOutput) {
        clearInterval(checkInterval);
        render();
      }
    }, 100);

    // Timeout after 5 seconds
    setTimeout(() => {
      clearInterval(checkInterval);
      if (!windowWithOpenAI.openai?.toolOutput) {
        root.render(
          <div style={{ 
            padding: '20px', 
            textAlign: 'center',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
          }}>
            <p>Waiting for flight data...</p>
          </div>
        );
      }
    }, 5000);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
