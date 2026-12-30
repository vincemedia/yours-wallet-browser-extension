/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { useEffect, useState } from 'react';
import { MemoryRouter as Router, Route, Routes } from 'react-router-dom';
import { RatingProvider } from './components/RatingPrompt';
import { Show } from './components/Show';
import { UnlockWallet } from './components/UnlockWallet';
import { UsbGate } from './components/UsbGate';
import { UsbBackupPill } from './components/UsbBackupPill';
import { useUsbBackupRunner } from './hooks/useUsbBackupRunner';
import { Decks, DemoPage } from './pages/Decks';
import { Catalog } from './pages/Catalog';
import { fullHeight } from './components/WalletView';
import { useActivityDetector } from './hooks/useActivityDetector';
import { useTheme } from './hooks/useTheme';
import { AppsAndTools } from './pages/AppsAndTools';
import { BsvWallet } from './pages/BsvWallet';
import { CreateAccount } from './pages/onboarding/CreateAccount';
import { ImportAccount } from './pages/onboarding/ImportAccount';
import { RestoreAccount } from './pages/onboarding/RestoreAccount';
import { Start } from './pages/onboarding/Start';
import { OrdWallet } from './pages/OrdWallet';
import { Settings } from './pages/Settings';
import { PageLoader } from './components/PageLoader';
import { useServiceContext } from './hooks/useServiceContext';
import { SyncingBlocks } from './components/SyncingBlocks';
import { StorageRepairOverlay } from './components/StorageRepairOverlay';
import { MasterRestore } from './pages/onboarding/MasterRestore';
import { BlockHeightProvider } from './contexts/providers/BlockHeightProvider';
import { SyncProvider } from './contexts/providers/SyncProvider';
import { BottomMenuProvider } from './contexts/providers/BottomMenuProvider';
import { SnackbarProvider } from './contexts/providers/SnackbarProvider';
import { SweepMigration } from './pages/SweepMigration';

/** Mounted inside the USB gate so the backup loop only runs while a key reads. */
const UsbBackupRunner = () => {
  useUsbBackupRunner();
  return null;
};

export const App = () => {
  const { theme } = useTheme();
  const { isLocked, isReady, chromeStorageService, setIsLocked, isSwitchingAccount } = useServiceContext();

  const [stale, setStale] = useState(false);
  const walletBg = theme.color.global.walletBackground;

  useActivityDetector(isLocked || stale, isReady, chromeStorageService);

  // Hidden tabs and stale views cannot host an unlock request. Let the
  // worker open its dedicated prompt if no usable wallet is visible.
  useEffect(() => {
    if (stale) return;
    let port: chrome.runtime.Port | undefined;
    const syncVisibility = () => {
      if (document.hidden) {
        port?.disconnect();
        port = undefined;
      } else {
        port ??= chrome.runtime.connect({ name: 'extension-popup' });
      }
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      port?.disconnect();
    };
  }, [stale]);

  // A locked panel or expanded tab may still have the previous deck’s network.
  // Stop showing the previous deck before its actions can run on a new one.
  useEffect(() => {
    if (!isReady || isSwitchingAccount) return;
    const identity = chromeStorageService.getCurrentAccountObject().selectedAccount;
    const changed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && changes.passKey?.oldValue && !changes.passKey.newValue) setIsLocked(true);
      if (area !== 'local' || !changes.selectedAccount || changes.selectedAccount.newValue === identity) return;
      if (!chromeStorageService.isSelectionFromThisView(changes.selectedAccount.newValue)) setStale(true);
    };
    chrome.storage.onChanged.addListener(changed);
    return () => chrome.storage.onChanged.removeListener(changed);
  }, [chromeStorageService, isReady, isLocked, isSwitchingAccount, setIsLocked]);

  useEffect(() => {
    if (!stale) return;
    const timer = window.setTimeout(() => window.location.reload(), 300);
    return () => window.clearTimeout(timer);
  }, [stale]);

  const handleUnlock = async () => {
    setIsLocked(false);
  };

  if (stale)
    return (
      <main className="flex min-h-96 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-bold">Opening the active deck…</h1>
        <button className="rounded-full bg-brand px-5 py-3 font-semibold" onClick={() => window.location.reload()}>
          Reload wallet
        </button>
      </main>
    );

  if (!isReady) {
    return (
      <div
        className="flex items-center justify-center relative p-0"
        style={{
          width: fullHeight ? 'min(100vw, 28rem)' : '24.5rem',
          height: fullHeight ? '100dvh' : 'min(100dvh, 37.5rem)',
          backgroundColor: walletBg,
        }}
      >
        <PageLoader message="Loading..." theme={theme} />
      </div>
    );
  }

  return (
    <div
      className="flex items-center justify-center relative p-0"
      style={{
        width: fullHeight ? 'min(100vw, 28rem)' : '24.5rem',
        height: fullHeight ? '100dvh' : 'min(100dvh, 37.5rem)',
        backgroundColor: walletBg,
      }}
    >
      <BlockHeightProvider>
        <SyncProvider>
          <BottomMenuProvider key={isLocked ? 'locked' : 'active'}>
            <div
              className="flex items-center justify-center w-full h-full relative"
              style={{ backgroundColor: walletBg }}
            >
              <SnackbarProvider>
                <SyncingBlocks />
                <StorageRepairOverlay />
                <Show when={!isLocked} whenFalseContent={<UnlockWallet onUnlock={handleUnlock} />}>
                  <UsbGate>
                    <UsbBackupRunner />
                    <UsbBackupPill />
                    <Show
                      when={!isSwitchingAccount}
                      whenFalseContent={<PageLoader message="Switching account..." theme={theme} />}
                    >
                      <Router>
                        <RatingProvider>
                          <Routes>
                            <Route path="/" element={<Start />} />
                            <Route
                              path="/create-wallet"
                              element={<CreateAccount onNavigateBack={() => null} newWallet />}
                            />
                            <Route
                              path="/restore-wallet"
                              element={<RestoreAccount onNavigateBack={() => null} newWallet />}
                            />
                            <Route
                              path="/import-wallet"
                              element={<ImportAccount onNavigateBack={() => null} newWallet />}
                            />
                            <Route path="/master-restore" element={<MasterRestore />} />
                            <Route path="/sweep" element={<SweepMigration />} />
                            <Route path="/bsv-wallet" element={<BsvWallet />} />
                            <Route path="/ord-wallet" element={<OrdWallet />} />
                            <Route path="/catalog" element={<Catalog />} />
                            <Route path="/decks" element={<Decks />} />
                            <Route path="/demo" element={<DemoPage />} />
                            <Route path="/tools" element={<AppsAndTools />} />
                            <Route path="/settings" element={<Settings />} />
                          </Routes>
                        </RatingProvider>
                      </Router>
                    </Show>
                  </UsbGate>
                </Show>
              </SnackbarProvider>
            </div>
          </BottomMenuProvider>
        </SyncProvider>
      </BlockHeightProvider>
    </div>
  );
};
