import { ReactNode, useLayoutEffect, useState } from 'react';
import { ThemeContext } from '../ColorThemeContext';
import { theme } from '../../theme';

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [light, set] = useState(() => localStorage.getItem('yours.appearance') === 'light');
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', !light);
    document.documentElement.classList.toggle('light', light);
    const sync = (e: StorageEvent) => {
      if (e.key === 'yours.appearance') set(e.newValue === 'light');
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [light]);
  const toggleLight = () => {
    localStorage.setItem('yours.appearance', light ? 'dark' : 'light');
    set(!light);
  };
  return (
    <ThemeContext.Provider value={{ theme: light ? paper : theme, light, toggleLight }}>
      {children}
    </ThemeContext.Provider>
  );
};

const paper = {
  ...theme,
  color: {
    global: { neutral: '#fff', gray: '#5f6b66', row: '#e7eae8', walletBackground: '#f1f3f1', contrast: '#0a0c0b' },
    component: {
      ...theme.color.component,
      bottomMenuBackground: '#f1f3f1',
      bottomMenuText: '#0a0c0b',
      pageLoaderText: '#0a0c0b',
      pageLoaderSpinner: '#06734a',
      tabUnselected: '#e7eae8',
      tabUnselectedText: '#0a0c0b',
    },
  },
};
