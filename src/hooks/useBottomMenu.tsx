import { useContext, useEffect } from 'react';
import { BottomMenuContext } from '../contexts/BottomMenuContext';
import { useNavigate, useLocation } from 'react-router-dom';

export const useBottomMenu = () => {
  const context = useContext(BottomMenuContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!context) {
    throw new Error('useBottomMenu must be used within a BottomMenuProvier');
  }

  useEffect(() => {
    if (!context || !navigate) return;
    if (!context.selected) return;
    const target = {
      bsv: '/bsv-wallet',
      ords: '/ord-wallet',
      settings: '/settings',
      tools: '/tools',
      catalog: '/catalog',
      decks: '/decks',
      demo: '/demo',
    }[context.selected];
    if (pathname !== target) navigate(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.selected]);

  return context;
};
