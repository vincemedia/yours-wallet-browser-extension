import { ReactNode, useCallback, useState } from 'react';
import { BottomMenu } from '../../components/BottomMenu';
import { useServiceContext } from '../../hooks/useServiceContext';
import { useTheme } from '../../hooks/useTheme';
import { BottomMenuContext, MenuItems } from '../BottomMenuContext';

interface BottomMenuProviderProps {
  children: ReactNode;
}

export const BottomMenuProvider = (props: BottomMenuProviderProps) => {
  const { children } = props;
  const { isLocked, isSwitchingAccount } = useServiceContext();
  const { theme } = useTheme();
  const [selected, setSelected] = useState<MenuItems | null>(null);
  const [query, setQuery] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  const handleSelect = useCallback((item: MenuItems, pageQuery?: string) => {
    setSelected(item);
    setQuery(pageQuery ?? '');
  }, []);

  const showMenu = useCallback(() => {
    setIsVisible(true);
  }, []);

  const hideMenu = useCallback(() => {
    setIsVisible(false);
  }, []);

  const clearSelection = useCallback(() => {
    setSelected(null);
  }, []);

  return (
    <BottomMenuContext.Provider
      value={{
        selected,
        handleSelect,
        clearSelection,
        isVisible,
        showMenu,
        hideMenu,
        query,
      }}
    >
      {!isLocked && !isSwitchingAccount && isVisible && selected !== 'demo' && (
        <BottomMenu theme={theme} handleSelect={handleSelect} selected={selected} />
      )}
      {children}
    </BottomMenuContext.Provider>
  );
};
