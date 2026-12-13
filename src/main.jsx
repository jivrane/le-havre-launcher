import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Polices embarquées : plus de dépendance à Google Fonts (fonctionne hors ligne, compatible CSP)
import '@fontsource/black-ops-one';
import '@fontsource/vt323';
import '@fontsource/exo-2/400.css';
import '@fontsource/exo-2/500.css';
import '@fontsource/exo-2/600.css';
import '@fontsource/exo-2/700.css';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
