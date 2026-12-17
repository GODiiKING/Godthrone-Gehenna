import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App.jsx';
import './styles/global.css';
import { store, actions } from './state/gameStore.js';
import { audio } from './game/managers/AudioManager.js';

// Test hook for automated browser tests only (opt-in via ?e2e).
if (new URLSearchParams(location.search).has('e2e')) window.__game = { store, actions, audio };

createRoot(document.getElementById('root')).render(<App />);
