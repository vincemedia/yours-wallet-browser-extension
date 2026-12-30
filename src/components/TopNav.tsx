import { DeckAvatar } from '../components/DeckAvatar';
import { ChevronDown, Copy, Github, Layers, Lock, Plus, RotateCcw, Settings } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import { YoursMark } from '@/components/brand/logo';
import { useServiceContext } from '../hooks/useServiceContext';
import { useBottomMenu } from '../hooks/useBottomMenu';
import { useSnackbar } from '../hooks/useSnackbar';
import { useSwitchDeck } from '../hooks/useSwitchDeck';
import { useTheme } from '../hooks/useTheme';
import { WalletView } from './WalletView';

export function TopNav() {
  const { chromeStorageService, lockWallet } = useServiceContext();
  const { account, selectedAccount } = chromeStorageService.getCurrentAccountObject();
  const { theme } = useTheme();
  const switchDeck = useSwitchDeck();
  const { handleSelect } = useBottomMenu();
  const { addSnackbar } = useSnackbar();
  if (!account) return null;
  const decks = chromeStorageService.getAllAccounts();
  return (
    <header className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-2 bg-background/95 px-4 backdrop-blur-xl">
      <YoursMark id="wallet-brand" className="h-7 shrink-0 max-[380px]:hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex min-w-0 items-center gap-2 rounded-full bg-surface py-1.5 pr-3 pl-1.5 text-sm font-semibold"
          aria-label="Switch decks"
        >
          <DeckAvatar account={account} size={24} />
          <span className="min-w-0 max-w-28 truncate">{account.name}</span>
          <ChevronDown size={14} />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-72 max-w-[calc(100vw-20px)] shadow-2xl" aria-label="Decks">
          <DropdownMenuRadioGroup value={selectedAccount} onValueChange={switchDeck}>
            {decks.map((deck) => (
              <div key={deck.addresses.identityAddress} className="flex items-center gap-1">
                <DropdownMenuRadioItem
                  className="min-h-12 min-w-0 flex-1 gap-2 rounded-lg pl-2"
                  aria-label={`Switch to ${deck.name} on ${deck.network}`}
                  value={deck.addresses.identityAddress}
                >
                  <DeckAvatar account={deck} size={28} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{deck.name}</span>
                    <span className="text-xs capitalize text-muted-foreground">{deck.network}</span>
                  </span>
                </DropdownMenuRadioItem>
                {deck.primaryAddress && (
                  <DropdownMenuItem
                    aria-label={`Copy receive address for ${deck.name} on ${deck.network}`}
                    title={deck.primaryAddress}
                    className="min-h-11 shrink-0 gap-1 px-2"
                    onSelect={() =>
                      void navigator.clipboard.writeText(deck.primaryAddress!).then(
                        () => addSnackbar(`${deck.name} receive address copied`, 'success'),
                        () => addSnackbar('Copy failed', 'error'),
                      )
                    }
                  >
                    <span className="font-mono text-xs text-muted-foreground">
                      {deck.primaryAddress.slice(0, 4)}…{deck.primaryAddress.slice(-4)}
                    </span>
                    <Copy />
                  </DropdownMenuItem>
                )}
              </div>
            ))}
          </DropdownMenuRadioGroup>
          <div className="my-1 border-t border-white/10" />
          <DropdownMenuItem onSelect={() => handleSelect('decks')}>
            <Layers /> Manage decks
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handleSelect('settings', 'create-account')}>
            <Plus /> New deck
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handleSelect('settings', 'restore-account')}>
            <RotateCcw /> Restore wallet
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={theme.settings.repo} target="_blank" rel="noreferrer">
              <Github /> View on GitHub
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="mr-auto shrink-0 rounded-full bg-[#14281f] px-2 py-1 text-[11px] font-semibold capitalize text-mint">
        {account.network}
      </span>
      <div className="flex shrink-0">
        <WalletView />
        <button
          className="grid size-10 place-items-center rounded-full hover:bg-surface-raised"
          aria-label="Settings"
          onClick={() => handleSelect('settings')}
        >
          <Settings size={18} />
        </button>
        <button
          className="grid size-10 place-items-center rounded-full hover:bg-surface-raised"
          aria-label="Lock wallet"
          onClick={() => void lockWallet()}
        >
          <Lock size={16} />
        </button>
      </div>
    </header>
  );
}
