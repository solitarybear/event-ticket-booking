import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// First-time visitors to the bare root see the landing page (public/welcome) instead of the login form.
if (window.location.pathname === '/' && !localStorage.getItem('token')) window.location.replace('/welcome/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
