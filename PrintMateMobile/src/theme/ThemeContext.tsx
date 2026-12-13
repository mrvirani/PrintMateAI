import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { ThemePalette, DARK_THEME, LIGHT_THEME } from './colors';
import { storage } from '../utils/storage';

export type ThemeMode = 'dark' | 'light' | 'system';

interface ThemeContextType {
  theme: ThemePalette;
  colors: ThemePalette;
  isDark: boolean;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export interface ThemeProviderProps {
  children: ReactNode;
  initialMode?: ThemeMode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  initialMode = 'dark',
}) => {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    storage.getItem('@printmate:themeMode').then((saved) => {
      if (saved && (saved === 'dark' || saved === 'light' || saved === 'system')) {
        setThemeModeState(saved as ThemeMode);
      }
    });
  }, []);

  const isDark = useMemo(() => {
    if (themeMode === 'system') {
      return systemScheme === 'dark';
    }
    return themeMode === 'dark';
  }, [themeMode, systemScheme]);

  const theme = useMemo(() => {
    return isDark ? DARK_THEME : LIGHT_THEME;
  }, [isDark]);

  const toggleTheme = () => {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    setThemeModeState(next);
    storage.setItem('@printmate:themeMode', next);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    storage.setItem('@printmate:themeMode', mode);
  };

  const value = useMemo(
    () => ({
      theme,
      colors: theme,
      isDark,
      themeMode,
      toggleTheme,
      setThemeMode,
    }),
    [theme, isDark, themeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

