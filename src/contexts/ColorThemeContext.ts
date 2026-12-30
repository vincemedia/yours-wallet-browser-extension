import { createContext } from 'react';
import { Theme } from '../theme.types';

export interface ThemeContextProps {
  theme: Theme;
  light: boolean;
  toggleLight: () => void;
}

export const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);
