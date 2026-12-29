import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChromeStorageService } from '../../services/ChromeStorage.service';
import { KeysService } from '../../services/Keys.service';
import { chainOf, endpointsOf, INACTIVITY_LIMIT } from '../../utils/constants';
import { ServiceContext, ServiceContextProps } from '../ServiceContext';
import { createContext } from '@1sat/actions';
import { fetchExchangeRate } from '../../utils/wallet';
import { createChromeCWI, OneSatServices } from '@1sat/wallet-browser';
import { gateWalletOnUsb } from '../../services/usbPresence';

const initializeServices = async (onUsbRemoved: () => void) => {
  const chromeStorageService = new ChromeStorageService();
  await chromeStorageService.getAndSetStorage();

  const keysService = new KeysService(chromeStorageService);

  // Create context using ChromeCWI (communicates with service worker via chrome.runtime.sendMessage)
  // USB key security: spend/sign calls from this page first confirm a
  // registered stick is present; two misses in a row lock the wallet.
  const chromeCWI = gateWalletOnUsb(createChromeCWI(), chromeStorageService, onUsbRemoved);
  const chain = chainOf(chromeStorageService.getNetwork());
  const services = new OneSatServices(chain, endpointsOf(chain).services);
  // chromeCWI is the gated background wallet — module owns apply.
  const apiContext = createContext(chromeCWI, {
    chain,
    services,
    isBaseWallet: false,
  });

  return {
    chromeStorageService,
    keysService,
    apiContext,
  };
};

export const ServiceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [services, setServices] = useState<Partial<ServiceContextProps>>({});
  const [isLocked, setIsLocked] = useState<boolean>(true); // Start locked until checkLockState runs
  const [failed, setFailed] = useState(false);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState<boolean>(false);
  const prevIsLockedRef = useRef<boolean | null>(null);
  const lockRef = useRef<() => void>(() => setIsLocked(true));
  useEffect(() => {
    if (services?.chromeStorageService) {
      const timestamp = Date.now();
      services.chromeStorageService.update({ lastActiveTime: isLocked ? 0 : timestamp, isLocked });
      // Notify background to destroy decrypted keys only on actual lock transitions,
      // not on initial render (where isLocked starts as true before checkLockState runs)
      if (isLocked && prevIsLockedRef.current === false) {
        chrome.runtime.sendMessage({ action: 'WALLET_LOCKED' }).catch(() => {});
      }
      prevIsLockedRef.current = isLocked;
    }
  }, [isLocked, services?.chromeStorageService]);

  useEffect(() => {
    const initServices = async () => {
      try {
        const initializedServices = await initializeServices(() => lockRef.current());
        const { chromeStorageService, apiContext } = initializedServices;
        const { account, lastActiveTime, isLocked: storedLock } = chromeStorageService.getCurrentAccountObject();

        // Unlocked only with session passKey AND within inactivity window.
        // lastActiveTime alone must not unlock (passKey is cleared on restart).
        if (!account?.encryptedKeys) {
          setIsLocked(false);
        } else {
          const passKey = await chromeStorageService.getPassKey();
          const withinTimeout =
            !!lastActiveTime && Date.now() - Number(lastActiveTime) < chromeStorageService.getLockTimeout();
          setIsLocked(!!storedLock || !(passKey && withinTimeout));
        }

        if (account) {
          // Pre-fetch exchange rate to cache it
          void fetchExchangeRate(apiContext.chain, apiContext.wocApiKey);
        }

        setServices({ ...initializedServices, isLocked, isReady, lockWallet });
        setIsReady(true);
      } catch (error) {
        console.error('Error initializing services:', error);
        setFailed(true);
      }
    };
    initServices();
    return () => {
      // Legacy cleanup — `walletImporting` was used by the old SyncBanner to show
      // an "Initializing..." state. Banner is gone, but clearing stale values in
      // long-time-user browsers is harmless.
      localStorage.removeItem('walletImporting');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Address/message sync runs in the service worker on unlock (initWallet).
  // Do not also run it here — concurrent popup+SW sync races storage.

  const lockWallet = useCallback(async () => {
    if (!isReady) return;
    setIsLocked(true);
  }, [isReady]);
  lockRef.current = () => setIsLocked(true);

  useEffect(() => {
    const checkLockState = async () => {
      if (!isReady || !services?.chromeStorageService) return;
      try {
        const chromeStorageService = services.chromeStorageService;
        await chromeStorageService.getAndSetStorage();
        const result = chromeStorageService.getCurrentAccountObject();
        const lastActiveTime = result?.lastActiveTime;
        const timeout = chromeStorageService.getLockTimeout() ?? INACTIVITY_LIMIT;

        if (!result?.account?.encryptedKeys) {
          setIsLocked(false);
          return;
        }

        const passKey = await chromeStorageService.getPassKey();
        const timedOut = !lastActiveTime || Date.now() - Number(lastActiveTime) >= timeout;

        if (result.isLocked || timedOut || !passKey) {
          lockWallet();
        } else {
          setIsLocked(false);
        }
      } catch (error) {
        console.error('Error checking lock state:', error);
      }
    };

    checkLockState();

    const interval = setInterval(checkLockState, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [lockWallet, isReady, services]);

  if (failed)
    return (
      <main className="mx-auto flex min-h-80 max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-bold">Wallet could not start</h1>
        <p role="alert">Unable to load wallet storage. Reopen the wallet or try again.</p>
        <button className="rounded-full bg-brand px-5 py-3 font-semibold" onClick={() => window.location.reload()}>
          Retry
        </button>
      </main>
    );

  return (
    <ServiceContext.Provider
      value={
        {
          ...services,
          isLocked,
          setIsLocked,
          isReady,
          lockWallet,
          isSwitchingAccount,
          setIsSwitchingAccount,
        } as ServiceContextProps
      }
    >
      {children}
    </ServiceContext.Provider>
  );
};
