import { createContext } from 'react';

export type MenuItems = 'bsv' | 'ords' | 'tools' | 'settings' | 'catalog' | 'decks' | 'demo';

type BottomMenuContextType = {
  selected: MenuItems | null;
  query: string;
  selectionVersion: number;
  handleSelect: (item: MenuItems, query?: string) => void;
  clearSelection: () => void;
  showMenu: () => void;
  hideMenu: () => void;
  isVisible: boolean;
};

export const BottomMenuContext = createContext<BottomMenuContextType | null>(null);
