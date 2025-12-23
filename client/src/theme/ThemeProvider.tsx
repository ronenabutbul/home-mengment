import React, { createContext, useContext, useEffect, useState } from 'react';
import { ConfigProvider, theme } from 'antd';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // Get initial theme from localStorage or system preference
  const getInitialTheme = (): ThemeMode => {
    const saved = localStorage.getItem('theme') as ThemeMode;
    if (saved) return saved;
    
    // Check system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  };

  const [mode, setMode] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    localStorage.setItem('theme', mode);
    // Update document class for styled-components
    document.documentElement.setAttribute('data-theme', mode);
    // Also update body class for Ant Design
    if (mode === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [mode]);

  const toggleMode = () => {
    setMode(prev => prev === 'light' ? 'dark' : 'light');
  };

  const antdTheme = {
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: '#667eea',
      borderRadius: 8,
    },
  };

  const styledTheme = {
    mode,
    colors: {
      primary: '#667eea',
      secondary: '#764ba2',
      background: mode === 'dark' ? '#141414' : '#f5f7fa',
      surface: mode === 'dark' ? '#1f1f1f' : '#ffffff',
      text: mode === 'dark' ? '#ffffff' : '#333333',
      textSecondary: mode === 'dark' ? '#bfbfbf' : '#666666',
      border: mode === 'dark' ? '#434343' : '#e0e0e0',
    },
  };

  return (
    <ThemeContext.Provider value={{ mode, toggleMode }}>
      <ConfigProvider theme={antdTheme} direction="rtl">
        <StyledThemeProvider theme={styledTheme}>
          {children}
        </StyledThemeProvider>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
};

