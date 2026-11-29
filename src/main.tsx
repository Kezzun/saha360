import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Intercept console.error to prevent annoying bottom-right UI overlays for non-critical or internal errors
const originalError = console.error;
console.error = (...args) => {
  const msg = args.join(' ');
  // Suppress Firebase internal connection/permission noise and meter parse errors
  if (
    msg.includes('@firebase/firestore') || 
    msg.includes('FirebaseError') || 
    msg.includes('PERMISSION_DENIED') || 
    msg.includes('Meter parse error') ||
    msg.includes('resource-exhausted')
  ) {
    console.warn('Suppressed Error:', ...args);
    return;
  }
  originalError(...args);
};


import { AuthProvider } from './context/AuthContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
