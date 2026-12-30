import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FlaskConical, RotateCcw } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { WalletView } from '../../components/WalletView';
import { Demo } from '../../components/Demo';
import { useBottomMenu } from '../../hooks/useBottomMenu';
import { useTheme } from '../../hooks/useTheme';
import { useServiceContext } from '../../hooks/useServiceContext';

export const Start = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { hideMenu, showMenu, handleSelect } = useBottomMenu();
  const { chromeStorageService } = useServiceContext();
  const { account } = chromeStorageService.getCurrentAccountObject();
  const [demo, setDemo] = useState(
    () => !chromeStorageService.getAllAccounts().length && localStorage.getItem('yours.setup') !== 'started',
  );

  useEffect(() => {
    if (account?.encryptedKeys) {
      showMenu();
      const switched = sessionStorage.getItem('yours.switchedDeck');
      sessionStorage.removeItem('yours.switchedDeck');
      handleSelect(
        switched === account.addresses.identityAddress ? 'decks' : theme.settings.services.ordinals ? 'ords' : 'bsv',
      );
      return;
    }
    hideMenu();
  }, [
    account?.encryptedKeys,
    account?.addresses.identityAddress,
    hideMenu,
    showMenu,
    handleSelect,
    theme.settings.services.ordinals,
  ]);

  if (account?.encryptedKeys) return null;
  if (demo)
    return (
      <Demo
        onExit={() => {
          localStorage.setItem('yours.setup', 'started');
          setDemo(false);
        }}
      />
    );

  return (
    <div className="flex h-full w-full flex-col items-center gap-3 overflow-y-auto bg-[radial-gradient(ellipse_at_50%_18%,#103227,transparent_58%)] px-6 pb-5 text-white">
      <div className="flex min-h-10 w-full justify-end pt-2">
        <WalletView />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <AnimatedMark className="h-20" />
        <h1 className="text-[2rem] font-extrabold tracking-tight">Yours Wallet</h1>
        <p className="max-w-60 text-sm text-[#adb5b1]">
          Keep your collectibles and Bitcoin SV together in your own deck.
        </p>
      </div>
      <button
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#a1ff8b] to-[#34d399] font-bold text-black"
        onClick={() => navigate('/create-wallet')}
      >
        Create a wallet <ArrowRight size={18} />
      </button>
      <button
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1a1d1b] font-semibold"
        onClick={() => navigate('/restore-wallet')}
      >
        <RotateCcw size={17} /> Restore a wallet
      </button>
      <button className="flex items-center gap-2 p-2 text-sm text-[#a1ff8b]" onClick={() => setDemo(true)}>
        <FlaskConical size={16} />
        Try the demo
      </button>
      <a className="text-xs text-zinc-400" href={theme.settings.repo} target="_blank" rel="noreferrer">
        View on GitHub
      </a>
    </div>
  );
};
