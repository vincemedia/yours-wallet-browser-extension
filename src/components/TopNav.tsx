import { DeckAvatar } from '../components/DeckAvatar';
import { ChevronDown, Copy, Layers, Lock, Plus, RotateCcw, Settings } from 'lucide-react';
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
import { WalletView } from './WalletView';

export function TopNav() {
  const { chromeStorageService, lockWallet } = useServiceContext();
  const { account, selectedAccount } = chromeStorageService.getCurrentAccountObject();
  const switchDeck = useSwitchDeck();
  const { handleSelect } = useBottomMenu();
  const { addSnackbar } = useSnackbar();
  if (!account) return null;
  return (
    <header className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-2 bg-background/95 px-4 backdrop-blur-xl">
      <YoursMark id="wallet-brand" className="h-7 max-[360px]:hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex min-w-0 items-center gap-2 rounded-full bg-surface py-1.5 pr-3 pl-1.5 text-sm font-semibold"
          aria-label="Switch decks"
        >
          <DeckAvatar account={account} size={24} />
          <span className="max-w-28 truncate">{account.name}</span>
          <ChevronDown size={14} />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64 shadow-2xl" aria-label="Decks">
          <DropdownMenuRadioGroup value={selectedAccount} onValueChange={switchDeck}>
            {chromeStorageService.getAllAccounts().map((deck) => (
              <DropdownMenuRadioItem
                className="min-h-11 gap-2 rounded-xl pl-2"
                key={deck.addresses.identityAddress}
                value={deck.addresses.identityAddress}
              >
                <DeckAvatar account={deck} size={28} />
                <span className="truncate">{deck.name}</span>
                <span className="text-xs text-muted-foreground">{deck.network}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <div className="my-1 border-t border-white/10" />
          {account.primaryAddress && (
            <DropdownMenuItem
              onSelect={() =>
                void navigator.clipboard.writeText(account.primaryAddress!).then(
                  () => addSnackbar('Receive address copied', 'success'),
                  () => addSnackbar('Copy failed', 'error'),
                )
              }
            >
              <Copy /> Copy receive address
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => handleSelect('decks')}>
            <Layers /> Manage decks
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handleSelect('settings', 'create-account')}>
            <Plus /> Create New Account
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handleSelect('settings', 'restore-account')}>
            <RotateCcw /> Restore / Import
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="mr-auto text-[11px] font-medium capitalize text-brand-ink">{account.network}</span>
      <div className="flex shrink-0">
        <WalletView />
        <button
          className="grid size-9 place-items-center rounded-full hover:bg-surface"
          aria-label="Settings"
          onClick={() => handleSelect('settings')}
        >
          <Settings size={17} />
        </button>
        <button
          className="grid size-9 place-items-center rounded-full hover:bg-surface"
          aria-label="Lock wallet"
          onClick={() => void lockWallet()}
        >
          <Lock size={16} />
        </button>
      </div>
    </header>
  );
}
