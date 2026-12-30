import { ReactNode } from 'react';
import { useSyncTracker } from '../../hooks/useSyncTracker';
import { SyncContext } from '../SyncContext';

export const SyncProvider = ({ children }: { children: ReactNode }) => {
  const { pendingCount, theme, updateBalance, isSyncing, syncRevision } = useSyncTracker();

  return (
    <SyncContext.Provider value={{ pendingCount, theme, updateBalance, isSyncing, syncRevision }}>
      {children}
    </SyncContext.Provider>
  );
};
