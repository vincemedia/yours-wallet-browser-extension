import { useState } from 'react';
import { Expand, PanelRight, PanelsTopLeft } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { setPanelPreference } from '../utils/walletView';

const query = new URLSearchParams(location.search);
const panel = query.has('sidePanel');
const tab = query.has('expanded');
export const fullHeight = panel || tab;

// Resolve this before a click so opening the side panel requires no async lookup.
let windowId: number | undefined;
if (!tab && typeof chrome.sidePanel?.open === 'function' && location.pathname === '/index.html') {
  void chrome.windows.getCurrent().then(async ({ id }) => {
    windowId = id;
    if (panel && id !== undefined) await setPanelPreference(id, true);
  });
}

async function changeView() {
  if (windowId === undefined) throw Error('No current window');
  if (!panel) {
    await chrome.sidePanel.open({ windowId });
    window.close();
    return;
  }
  await setPanelPreference(windowId, false);
  // Chrome before 127 may restrict openPopup. The next toolbar click
  // still opens the native popup.
  await chrome.action.openPopup?.({ windowId }).catch(() => {});
  const api = chrome.sidePanel as typeof chrome.sidePanel & {
    close?: (options: { windowId: number }) => Promise<void>;
  };
  if (api.close) await api.close({ windowId });
  else window.close();
}

export function WalletView() {
  const [failed, setFailed] = useState(false);
  const [pending, confirm] = useState<'switch' | 'expand'>();
  if (tab) return null;
  const choose = (view: 'switch' | 'expand') => {
    const editing = Array.from(
      document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea',
      ),
    ).some((field) => field.value && !field.readOnly && field.getClientRects().length);
    if (editing && pending !== view) {
      confirm(view);
      return;
    }
    confirm(undefined);
    setFailed(false);
    if (view === 'expand')
      void chrome.tabs.create({ url: chrome.runtime.getURL('index.html?expanded') }).catch(() => setFailed(true));
    else void changeView().catch(() => setFailed(true));
  };
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) confirm(undefined);
      }}
    >
      <DropdownMenuTrigger
        title="Wallet view"
        aria-label="Wallet view"
        className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/10"
      >
        <PanelRight size={17} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {typeof chrome.sidePanel?.open === 'function' && (
          <DropdownMenuItem
            className="min-h-11"
            onSelect={(event) => {
              event.preventDefault();
              choose('switch');
            }}
          >
            {panel ? (
              <>
                <PanelsTopLeft />
                Switch to popup
              </>
            ) : (
              <>
                <PanelRight />
                Open in side panel
              </>
            )}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="min-h-11"
          onSelect={(event) => {
            event.preventDefault();
            choose('expand');
          }}
        >
          <Expand /> Open wallet in a tab
        </DropdownMenuItem>
        {pending && (
          <p role="alert" className="p-3 text-xs">
            Unsaved entries stay in this view and may be lost when it closes. Choose{' '}
            {pending === 'expand' ? 'Open wallet in a tab' : panel ? 'Switch to popup' : 'Open in side panel'} again to
            continue.
          </p>
        )}
        {failed && (
          <p role="alert" className="p-2 text-xs text-rose-300">
            Couldn’t switch views. Try the toolbar icon.
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
