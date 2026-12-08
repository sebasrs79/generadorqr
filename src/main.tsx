import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initQRToolBridge } from './core/bridge';
import App from './App';
import './index.css';

initQRToolBridge();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root mount element "#root" not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
