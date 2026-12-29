import { DeckAvatar } from '../components/DeckAvatar';
import { useEffect, useState } from 'react';
import { Check, ChevronRight, FlaskConical, Plus, RotateCcw, Settings, Wallet } from 'lucide-react';
import { DeckViewer, type Finish } from '@/components/accounts/deck-viewer';
import { useServiceContext } from '../hooks/useServiceContext';
import { useSwitchDeck } from '../hooks/useSwitchDeck';
import { useBottomMenu } from '../hooks/useBottomMenu';
import { TopNav } from '../components/TopNav';
import { Demo } from '../components/Demo';
import { loadPreview } from '../utils/deckPreview';
import { snapshotKey, type Snapshot } from '../utils/collectibles';

export function DemoPage() {
  const { handleSelect } = useBottomMenu();
  return <Demo exitLabel="Back to wallet" onExit={() => handleSelect('decks')} />;
}

export function Decks() {
  const { chromeStorageService } = useServiceContext();
  const { selectedAccount } = chromeStorageService.getCurrentAccountObject();
  const accounts = chromeStorageService.getAllAccounts();
  const [preview, setPreview] = useState(selectedAccount);
  const viewed = accounts.find((a) => a.addresses.identityAddress === preview);
  const switchDeck = useSwitchDeck();
  const { handleSelect } = useBottomMenu();
  const key = snapshotKey(viewed?.network ?? '', preview ?? '');
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({});
  useEffect(() => {
    let active = true;
    void loadPreview(key)
      .catch(() => undefined)
      .then((data) => {
        if (active) setSnapshots(data ? { [key]: data } : {});
      });
    return () => {
      active = false;
    };
  }, [key]);
  const snapshot = snapshots[key];
  const finishKey = key + ':finish';
  const [finish, setFinish] = useState<Finish>(() => (localStorage.getItem(finishKey) as Finish) || 'Gloss');
  useEffect(() => setFinish((localStorage.getItem(finishKey) as Finish) || 'Gloss'), [finishKey]);
  const viewingOther = preview !== selectedAccount;
  return (
    <div className="size-full overflow-y-auto px-4 pt-16 pb-24">
      <TopNav />
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Your</p>
          <h1 className="text-display text-[28px] leading-tight">Decks</h1>
        </div>
        <button
          aria-label="Manage accounts"
          className="grid size-11 place-items-center rounded-full bg-surface"
          onClick={() => handleSelect('settings', 'manage-accounts')}
        >
          <Wallet size={19} />
        </button>
      </div>
      {viewed && (
        <DeckViewer
          key={key}
          account={{ name: viewed.name, avatarSeed: viewed.name }}
          visible={snapshot?.cards ?? []}
          finish={finish}
          onFinish={
            viewingOther
              ? undefined
              : (value) => {
                  setFinish(value);
                  localStorage.setItem(finishKey, value);
                }
          }
          onCollection={() => {
            if (viewingOther) setPreview(selectedAccount);
            else handleSelect('ords');
          }}
          collectionLabel={viewingOther ? 'End preview' : 'Collection'}
        />
      )}
      <p className="my-2 text-center text-xs text-muted-foreground" aria-live="polite">
        {viewingOther ? 'Read-only preview · ' : ''}
        {snapshot
          ? snapshot.count + ' collectibles · ' + new Date(snapshot.updated).toLocaleString()
          : 'Open Collection in this deck to load its artwork.'}
      </p>
      <div className="flex flex-col gap-2">
        {accounts.map((a) => {
          const id = a.addresses.identityAddress;
          const active = selectedAccount === id;
          return (
            <div
              key={id}
              className={
                'flex items-center gap-2 rounded-[1.25rem] p-3 ' + (id === preview ? 'bg-secondary' : 'bg-surface')
              }
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                aria-label={'Preview ' + a.name}
                aria-pressed={id === preview}
                onClick={() => setPreview(id)}
              >
                <DeckAvatar account={a} size={40} />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{a.name}</span>
                  <span className="block truncate text-xs capitalize text-muted-foreground">{a.network}</span>
                </span>
              </button>
              {active ? (
                <span className="flex items-center gap-1 text-xs font-bold text-brand-ink">
                  <Check size={15} />
                  Active
                </span>
              ) : (
                <button
                  aria-label={'Switch to ' + a.name}
                  className="rounded-full bg-brand px-4 py-2 text-sm font-bold"
                  onClick={() => void switchDeck(id)}
                >
                  Switch
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="my-4 flex gap-2">
        <button
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-surface font-semibold"
          onClick={() => handleSelect('settings', 'create-account')}
        >
          <Plus size={16} />
          New deck
        </button>
        <button
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-surface font-semibold"
          onClick={() => handleSelect('settings', 'restore-account')}
        >
          <RotateCcw size={16} />
          Restore one
        </button>
      </div>
      <div className="rounded-3xl bg-surface">
        <button onClick={() => handleSelect('settings')} className="flex w-full items-center gap-3 p-4">
          <Settings size={19} />
          Settings and backups
          <ChevronRight className="ml-auto" size={16} />
        </button>
        <button
          onClick={() => handleSelect('demo')}
          className="flex w-full items-center gap-3 border-t border-border p-4"
        >
          <FlaskConical size={19} />
          Try the demo
          <ChevronRight className="ml-auto" size={16} />
        </button>
      </div>
    </div>
  );
}
