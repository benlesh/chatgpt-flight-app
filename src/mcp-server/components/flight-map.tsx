import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FlightMap } from './FlightMap.js';

interface Flight {
  lat: number;
  lon: number;
  callsign: string;
  altitude: string;
  velocity: string;
  originCountry: string;
  heading: number | null;
  category: number | null;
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

  function getFlights(): Flight[] {
    const windowWithOpenAI = window as WindowWithOpenAI;
    
    // Log the entire window.openai structure for debugging
    console.log('window.openai:', windowWithOpenAI.openai);
    console.log('window.openai?.toolOutput:', windowWithOpenAI.openai?.toolOutput);
    
    // Try multiple possible data structures
    // 1. Direct toolOutput.flights
    if (windowWithOpenAI.openai?.toolOutput?.flights) {
      console.log('Found flights in toolOutput.flights');
      return windowWithOpenAI.openai.toolOutput.flights;
    }
    
    // 2. Check if toolOutput itself is the flights array
    if (Array.isArray(windowWithOpenAI.openai?.toolOutput)) {
      console.log('Found flights as direct toolOutput array');
      return windowWithOpenAI.openai.toolOutput as Flight[];
    }
    
    // 3. Check if structuredContent exists (might be set directly)
    if ((windowWithOpenAI.openai as any)?.structuredContent?.flights) {
      console.log('Found flights in structuredContent.flights');
      return (windowWithOpenAI.openai as any).structuredContent.flights;
    }
    
    // 4. Check if data is nested differently
    const toolOutput = windowWithOpenAI.openai?.toolOutput;
    if (toolOutput && typeof toolOutput === 'object') {
      // Check all keys for flights array
      for (const key in toolOutput) {
        if (Array.isArray((toolOutput as any)[key])) {
          const arr = (toolOutput as any)[key];
          if (arr.length > 0 && arr[0]?.lat !== undefined && arr[0]?.lon !== undefined) {
            console.log(`Found flights in toolOutput.${key}`);
            return arr;
          }
        }
      }
    }
    
    return [];
  }

  function render() {
    try {
      const flights = getFlights();
      
      console.log('Rendering FlightMap with', flights.length, 'flights');
      if (flights.length > 0) {
        console.log('Sample flight data:', flights[0]);
      } else {
        console.log('No flights found, checking window.openai structure...');
        const windowWithOpenAI = window as WindowWithOpenAI;
        console.log('Full window.openai structure:', JSON.stringify(windowWithOpenAI.openai, null, 2));
      }
      
      root.render(
        <StrictMode>
          <FlightMap flights={flights} />
        </StrictMode>
      );
    } catch (error) {
      console.error('Error rendering FlightMap:', error);
      root.render(
        <div style={{ 
          padding: '20px', 
          textAlign: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
        }}>
          <p>Error loading flight map: {error instanceof Error ? error.message : String(error)}</p>
          <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
            Check browser console for details.
          </p>
        </div>
      );
    }
  }

  // Check if OpenAI context is available immediately
  const windowWithOpenAI = window as WindowWithOpenAI;
  const initialFlights = getFlights();
  
  if (initialFlights.length > 0) {
    console.log('Found flights immediately, rendering...');
    render();
    return;
  }

  // Show loading state immediately
  root.render(
    <div style={{ 
      padding: '20px', 
      textAlign: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
    }}>
      <p>Waiting for flight data...</p>
    </div>
  );

  // Wait for OpenAI context to be ready
  let checkCount = 0;
  const maxChecks = 100; // 10 seconds at 100ms intervals
  
  const checkInterval = setInterval(() => {
    checkCount++;
    const flights = getFlights();
    
    if (flights.length > 0) {
      console.log(`Found flights after ${checkCount * 100}ms, rendering...`);
      clearInterval(checkInterval);
      render();
    } else if (checkCount >= maxChecks) {
      clearInterval(checkInterval);
      console.error('Timeout waiting for flight data');
      console.error('window.openai:', windowWithOpenAI.openai);
      root.render(
        <div style={{ 
          padding: '20px', 
          textAlign: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
        }}>
          <p>Waiting for flight data...</p>
          <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
            If this persists, check the browser console for debugging information.
          </p>
        </div>
      );
    }
  }, 100);

  // Also listen for custom events that might signal data availability
  window.addEventListener('openai-tool-output', () => {
    console.log('Received openai-tool-output event');
    const flights = getFlights();
    if (flights.length > 0) {
      clearInterval(checkInterval);
      render();
    }
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
