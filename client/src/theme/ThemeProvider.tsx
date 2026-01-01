import React, { createContext, useContext, useEffect, useState } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import heIL from 'antd/locale/he_IL';
import enUS from 'antd/locale/en_US';
import { i18nStore } from '../stores/I18n/i18n.store';
import { observer } from 'mobx-react-lite';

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

/**
 * Design System Theme Provider
 * 
 * Implements a sophisticated color system inspired by Google Material Design 3
 * with semantic tokens for consistent theming across light and dark modes.
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = observer(({ children }) => {
  const getInitialTheme = (): ThemeMode => {
    const saved = localStorage.getItem('theme') as ThemeMode;
    if (saved) return saved;
    
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  };

  const [mode, setMode] = useState<ThemeMode>(getInitialTheme);
  const isRTL = i18nStore.currentLanguage === 'he';

  useEffect(() => {
    localStorage.setItem('theme', mode);
    document.documentElement.setAttribute('data-theme', mode);
    
    if (mode === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [mode]);

  const toggleMode = () => {
    setMode(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Ant Design theme configuration matching our CSS custom properties
  const antdThemeConfig = {
    algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      // Primary colors
      colorPrimary: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      colorPrimaryHover: mode === 'dark' ? '#aecbfa' : '#1557b0',
      colorPrimaryBg: mode === 'dark' ? '#1f3a5f' : '#e8f0fe',
      
      // Success colors
      colorSuccess: mode === 'dark' ? '#81c995' : '#1e8e3e',
      colorSuccessBg: mode === 'dark' ? '#1e3a29' : '#e6f4ea',
      
      // Warning colors
      colorWarning: mode === 'dark' ? '#fdd663' : '#f9ab00',
      colorWarningBg: mode === 'dark' ? '#3d3523' : '#fef7e0',
      
      // Error colors
      colorError: mode === 'dark' ? '#f28b82' : '#d93025',
      colorErrorBg: mode === 'dark' ? '#3c2626' : '#fce8e6',
      
      // Info colors
      colorInfo: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      colorInfoBg: mode === 'dark' ? '#1f3a5f' : '#e8f0fe',
      
      // Background colors
      colorBgContainer: mode === 'dark' ? '#1f1f1f' : '#ffffff',
      colorBgElevated: mode === 'dark' ? '#2d2d2d' : '#ffffff',
      colorBgLayout: mode === 'dark' ? '#121212' : '#f0f4f8',
      colorBgSpotlight: mode === 'dark' ? '#323232' : '#f8f9fa',
      
      // Text colors
      colorText: mode === 'dark' ? '#e8eaed' : '#202124',
      colorTextSecondary: mode === 'dark' ? '#9aa0a6' : '#5f6368',
      colorTextTertiary: mode === 'dark' ? '#80868b' : '#80868b',
      colorTextQuaternary: mode === 'dark' ? '#5f6368' : '#9aa0a6',
      
      // Border colors
      colorBorder: mode === 'dark' ? '#3c4043' : '#e8eaed',
      colorBorderSecondary: mode === 'dark' ? '#323232' : '#f1f3f4',
      
      // Border radius
      borderRadius: 6,
      borderRadiusSM: 4,
      borderRadiusLG: 8,
      borderRadiusXS: 2,
      
      // Font
      fontFamily: "'Heebo', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontSize: 15,
      
      // Control heights
      controlHeight: 40,
      controlHeightSM: 32,
      controlHeightLG: 48,
      
      // Motion
      motionDurationFast: '0.15s',
      motionDurationMid: '0.2s',
      motionDurationSlow: '0.3s',
      
      // Shadows
      boxShadow: mode === 'dark' 
        ? '0 2px 4px rgba(0, 0, 0, 0.16), 0 1px 2px rgba(0, 0, 0, 0.24)'
        : '0 2px 4px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06)',
      boxShadowSecondary: mode === 'dark'
        ? '0 4px 8px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.24)'
        : '0 4px 8px rgba(0, 0, 0, 0.04), 0 2px 4px rgba(0, 0, 0, 0.06)',
    },
    components: {
      Button: {
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
        paddingContentHorizontal: 20,
        fontWeight: 500,
      },
      Card: {
        paddingLG: 24,
        borderRadiusLG: 8,
      },
      Input: {
        paddingBlock: 8,
        paddingInline: 12,
      },
      Select: {
        optionPadding: '8px 12px',
      },
      Table: {
        headerBg: mode === 'dark' ? '#282828' : '#f8f9fa',
        rowHoverBg: mode === 'dark' ? '#323232' : '#f1f3f4',
        borderColor: mode === 'dark' ? '#3c4043' : '#e8eaed',
      },
      Menu: {
        itemBorderRadius: 4,
        itemMarginBlock: 4,
        itemMarginInline: 8,
        itemPaddingInline: 16,
        itemSelectedBg: mode === 'dark' ? '#1f3a5f' : '#e8f0fe',
        itemSelectedColor: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
        itemHoverBg: mode === 'dark' ? '#323232' : '#f1f3f4',
      },
      Modal: {
        borderRadiusLG: 12,
        paddingMD: 24,
        paddingContentHorizontalLG: 28,
      },
      Tag: {
        borderRadiusSM: 999,
        defaultBg: mode === 'dark' ? '#323232' : '#f1f3f4',
      },
      Badge: {
        textFontWeight: 600,
        textFontSize: 11,
      },
      Alert: {
        borderRadiusLG: 6,
      },
      Tooltip: {
        borderRadius: 4,
        colorBgSpotlight: mode === 'dark' ? '#3c4043' : '#202124',
      },
      Dropdown: {
        borderRadiusLG: 6,
        paddingBlock: 4,
      },
      Layout: {
        headerBg: mode === 'dark' ? '#1f1f1f' : '#ffffff',
        siderBg: mode === 'dark' ? '#1f1f1f' : '#ffffff',
        bodyBg: mode === 'dark' ? '#121212' : '#f0f4f8',
      },
    },
  };

  // Styled-components theme for custom components
  const styledTheme = {
    mode,
    colors: {
      // Primary
      primary: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      primaryHover: mode === 'dark' ? '#aecbfa' : '#1557b0',
      primaryLight: mode === 'dark' ? '#1f3a5f' : '#e8f0fe',
      primarySurface: mode === 'dark' ? '#1a2332' : '#f8faff',
      
      // Secondary
      secondary: mode === 'dark' ? '#9aa0a6' : '#5f6368',
      secondaryHover: mode === 'dark' ? '#bdc1c6' : '#3c4043',
      
      // Semantic
      success: mode === 'dark' ? '#81c995' : '#1e8e3e',
      successLight: mode === 'dark' ? '#1e3a29' : '#e6f4ea',
      warning: mode === 'dark' ? '#fdd663' : '#f9ab00',
      warningLight: mode === 'dark' ? '#3d3523' : '#fef7e0',
      error: mode === 'dark' ? '#f28b82' : '#d93025',
      errorLight: mode === 'dark' ? '#3c2626' : '#fce8e6',
      info: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      infoLight: mode === 'dark' ? '#1f3a5f' : '#e8f0fe',
      
      // Background
      background: mode === 'dark' ? '#1f1f1f' : '#ffffff',
      backgroundSecondary: mode === 'dark' ? '#282828' : '#f8f9fa',
      backgroundTertiary: mode === 'dark' ? '#323232' : '#f1f3f4',
      canvas: mode === 'dark' ? '#121212' : '#f0f4f8',
      
      // Surface
      surface: mode === 'dark' ? '#1f1f1f' : '#ffffff',
      surfaceRaised: mode === 'dark' ? '#2d2d2d' : '#ffffff',
      surfaceOverlay: mode === 'dark' ? '#323232' : '#ffffff',
      surfaceInteractive: mode === 'dark' ? '#323232' : '#f1f3f4',
      surfaceInteractiveHover: mode === 'dark' ? '#3c3c3c' : '#e8eaed',
      
      // Text
      text: mode === 'dark' ? '#e8eaed' : '#202124',
      textSecondary: mode === 'dark' ? '#9aa0a6' : '#5f6368',
      textTertiary: mode === 'dark' ? '#80868b' : '#80868b',
      textDisabled: mode === 'dark' ? '#5f6368' : '#9aa0a6',
      textInverse: mode === 'dark' ? '#202124' : '#ffffff',
      textLink: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      
      // Border
      border: mode === 'dark' ? '#3c4043' : '#e8eaed',
      borderSubtle: mode === 'dark' ? '#323232' : '#f1f3f4',
      borderStrong: mode === 'dark' ? '#5f6368' : '#dadce0',
      borderFocus: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
      
      // Icon
      icon: mode === 'dark' ? '#9aa0a6' : '#5f6368',
      iconSubtle: mode === 'dark' ? '#80868b' : '#80868b',
      iconPrimary: mode === 'dark' ? '#8ab4f8' : '#1a73e8',
    },
    spacing: {
      xs: '4px',
      sm: '8px',
      md: '16px',
      lg: '24px',
      xl: '32px',
      xxl: '48px',
    },
    borderRadius: {
      xs: '2px',
      sm: '4px',
      md: '6px',
      lg: '8px',
      xl: '12px',
      full: '9999px',
    },
    shadows: {
      xs: mode === 'dark' 
        ? '0 1px 2px rgba(0, 0, 0, 0.16)' 
        : '0 1px 2px rgba(0, 0, 0, 0.04)',
      sm: mode === 'dark'
        ? '0 2px 4px rgba(0, 0, 0, 0.16), 0 1px 2px rgba(0, 0, 0, 0.24)'
        : '0 2px 4px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06)',
      md: mode === 'dark'
        ? '0 4px 8px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.24)'
        : '0 4px 8px rgba(0, 0, 0, 0.04), 0 2px 4px rgba(0, 0, 0, 0.06)',
      lg: mode === 'dark'
        ? '0 8px 16px rgba(0, 0, 0, 0.24), 0 4px 8px rgba(0, 0, 0, 0.16)'
        : '0 8px 16px rgba(0, 0, 0, 0.06), 0 4px 8px rgba(0, 0, 0, 0.04)',
      xl: mode === 'dark'
        ? '0 16px 32px rgba(0, 0, 0, 0.32), 0 8px 16px rgba(0, 0, 0, 0.16)'
        : '0 16px 32px rgba(0, 0, 0, 0.08), 0 8px 16px rgba(0, 0, 0, 0.04)',
    },
    transitions: {
      fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
      base: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
      slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
      spring: '500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    },
  };

  return (
    <ThemeContext.Provider value={{ mode, toggleMode }}>
      <ConfigProvider 
        theme={antdThemeConfig} 
        direction={isRTL ? 'rtl' : 'ltr'}
        locale={isRTL ? heIL : enUS}
      >
        <StyledThemeProvider theme={styledTheme}>
          {children}
        </StyledThemeProvider>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
});
