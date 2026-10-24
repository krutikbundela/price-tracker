import './validation-policy.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Currency } from '@price-tracker/contracts';
import './theme.css';
import { ThemeProvider, ThemePreference } from './theme/ThemeProvider.js';
import { createWebTransport } from './transport.js';
createWebTransport(fetch); // Construct configuration only; the inert shell sends no request.

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');
createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <main className="bg-surface text-content">
        <h1>Personal Price Tracker</h1>
        <p>Your private shopping catalog is being built.</p>
        <p>Foundation preview · {Currency.parse('INR')}</p>
        <p>Store tracking and notifications are currently unavailable.</p>
        <ThemePreference />
      </main>
    </ThemeProvider>
  </StrictMode>,
);
