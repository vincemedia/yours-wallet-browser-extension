import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

const Theme = createContext({ theme: 'dark', resolvedTheme: 'dark', setTheme: (_theme: string) => {} });
export const useTheme = () => useContext(Theme);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState('dark');
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  return <Theme.Provider value={{ theme, resolvedTheme: theme, setTheme }}>{children}</Theme.Provider>;
}
