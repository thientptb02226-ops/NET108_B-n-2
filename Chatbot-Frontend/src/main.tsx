import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

try {
  const savedTheme = localStorage.getItem('net108_theme');
  document.documentElement.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light';
} catch {
  document.documentElement.dataset.theme = 'light';
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
