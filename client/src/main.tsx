import React from 'react';
import ReactDOM from 'react-dom/client';
import { App as AntApp } from 'antd';
import App from './App';
import { ThemeProvider } from './theme/ThemeProvider';
import './i18n/config';
import './index.css';
import './utils/axios.config'; // Initialize axios interceptors

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <AntApp>
        <App />
      </AntApp>
    </ThemeProvider>
  </React.StrictMode>
);

