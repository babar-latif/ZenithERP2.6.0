import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './src/App';
import { AuthProvider } from './src/context/AuthContext';
import { StyleProvider } from './src/context/StyleContext';
import { ApiConfigProvider } from './src/context/ApiConfigContext';

const container = document.getElementById('root');
const root = createRoot(container!);

root.render(
  <React.StrictMode>
    <ApiConfigProvider>
      <AuthProvider>
        <StyleProvider>
          <App />
        </StyleProvider>
      </AuthProvider>
    </ApiConfigProvider>
  </React.StrictMode>
);
