import { useRef } from 'react';
import { useServiceContext } from './useServiceContext';
import { useSnackbar } from './useSnackbar';

export function useSwitchDeck() {
  const { chromeStorageService, wallet, setIsSwitchingAccount } = useServiceContext();
  const { addSnackbar } = useSnackbar();
  const pending = useRef(false);
  return async (identity: string) => {
    if (pending.current || identity === chromeStorageService.getCurrentAccountObject().selectedAccount) return;
    pending.current = true;
    setIsSwitchingAccount(true);
    try {
      await wallet?.close?.();
      await chromeStorageService.switchAccount(identity);
      sessionStorage.setItem('yours.switchedDeck', identity);
      window.location.reload();
    } catch {
      pending.current = false;
      setIsSwitchingAccount(false);
      addSnackbar('Failed to switch decks. Please try again.', 'error');
    }
  };
}
