import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
// These were the clerk functionality
// import { ClerkProvider } from '@clerk/clerk-react';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import './utils/api.js';
import './index.css';

// These were the clerk functionality
// const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_test_ZW5hYmxlZC1rb2RpYWstMTkuY2xlcmsuYWNjb3VudHMuZGV2JA';

const appTree = (
  <AppProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </AppProvider>
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* These were the clerk functionality
    <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
      {appTree}
    </ClerkProvider>
    */}
    {appTree}
  </StrictMode>
);
