import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, CheckCheck, FolderPlus, LayoutGrid, RefreshCw, Rows3, Search, Trash2 } from 'lucide-react';
import type { WalletOutput } from '@bsv/sdk';
import { AlbumViewer, Leaf } from '@/components/collection/album-viewer';
import emptyDeck from '../assets/empty-deck.webp';
import { YoursLogo } from '@/components/brand/logo';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useServiceContext } from '../hooks/useServiceContext';
import { useTheme } from '../hooks/useTheme';
import { useBottomMenu } from '../hooks/useBottomMenu';
import { getOutputName, getTagValue, resolveOriginOutpoint } from '../utils/format';
import { savePreview } from '../utils/deckPreview';
import { asCard, snapshotKey } from '../utils/collectibles';
import { Ordinal } from './Ordinal';
import { InspectArt } from './InspectArt';

const series = (name: string) => ({
  name,
  aspect: 'square' as const,
  category: '1Sat Ordinals',
  palette: { stops: ['#175542'] },
});
const views = [
  ['Grid', LayoutGrid],
  ['List', Rows3],
  ['Album', BookOpen],
] as const;
type Folder = { name: string; items: string[] };
function readFolders(key: string): Folder[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
}

export function LiveCollection({
  outputs,
  selected,
  disabled,
  toggle,
  clear,
  error,
  refresh,
  hasMore,
  more,
  loading,
}: {
  outputs: WalletOutput[];
  selected: WalletOutput[];
  disabled: (item: WalletOutput) => boolean;
  toggle: (item: WalletOutput) => void;
  clear: () => void;
  error: boolean;
  refresh: () => void;
  hasMore: boolean;
  more: () => void;
  loading: boolean;
}) {
  const { chromeStorageService, apiContext } = useServiceContext();
  const { account, selectedAccount } = chromeStorageService.getCurrentAccountObject();
  const { theme } = useTheme();
  const { handleSelect } = useBottomMenu();
  const key = snapshotKey(account?.network ?? '', selectedAccount ?? '');
  const folderKey = key + ':folders';
  const [folders, setFolders] = useState<Folder[]>(() => readFolders(folderKey));
  const [folder, choose] = useState('');
  const [making, make] = useState(false);
  const [name, rename] = useState('');
  const [search, find] = useState('');
  const [paused, pause] = useState(false);
  const [view, setView] = useState('Album');
  const [selecting, select] = useState(false);
  const [inspecting, inspect] = useState('');
  const [page, remember] = useState<Record<string, number>>({});
  const urlFor = useCallback((id: string) => apiContext.services!.ordfs.getContentUrl(id), [apiContext.services]);
  const entries = useMemo(
    () =>
      outputs
        .filter((o) => getTagValue(o.tags, 'type') !== 'application/bsv-20')
        .map((o) => ({
          output: o,
          card: asCard(o, urlFor),
          origin: resolveOriginOutpoint(o) ?? o.outpoint,
          name: String(getOutputName(o, 'Ordinal ' + o.outpoint.slice(0, 8))),
        })),
    [outputs, urlFor],
  );
  useEffect(() => {
    if (error || loading || !selectedAccount || !account?.network) return;
    const controller = new AbortController();
    const cards = entries.flatMap(({ card, output }) =>
      card
        ? [
            {
              ...card,
              // Never persist a private label from customInstructions.
              name: getTagValue(output.tags, 'name')?.slice(0, 120) || 'Ordinal ' + output.outpoint.slice(0, 8),
            },
          ]
        : [],
    );
    void savePreview(key, { cards, count: entries.length, updated: Date.now() }, controller.signal).catch(() => {
      // Preview storage is optional and must never block the live collection.
    });
    return () => controller.abort();
  }, [entries, key, error, loading, selectedAccount, account?.network]);

  const current = folders.find((f) => f.name === folder);
  const query = search.trim().toLowerCase();
  const searching = !!query && hasMore && !paused && !error;
  useEffect(() => {
    if (!searching || loading) return;
    const timer = setTimeout(more, 400);
    return () => clearTimeout(timer);
  }, [query, searching, loading, more]);
  const matches = entries.filter((entry) =>
    [entry.name, entry.origin, entry.output.outpoint, entry.card?.collection].join(' ').toLowerCase().includes(query),
  );
  const listed = matches.filter((entry) => entry.output.tags?.includes('ordlock')).length;
  const origins = new Set(matches.map((entry) => entry.origin));
  const filters = [
    { id: '', count: matches.length },
    { id: 'Listed', count: listed },
    { id: 'Unlisted', count: matches.length - listed },
    ...folders.map((f) => ({ id: f.name, count: f.items.filter((id) => origins.has(id)).length })),
  ];
  const visible = matches.filter(
    (e) =>
      (!current || current.items.includes(e.origin)) &&
      (folder !== 'Listed' || e.output.tags?.includes('ordlock')) &&
      (folder !== 'Unlisted' || !e.output.tags?.includes('ordlock')),
  );
  const cards = visible.flatMap((e) => (e.card ? [e.card] : []));
  const album = view === 'Album' && !selecting && cards.length > 0;
  const rows = album ? visible.filter((e) => !e.card) : visible;
  const resetResults = () => {
    remember({});
    clear();
  };
  const filterFolder = (next: string) => {
    if (folder === next) return;
    resetResults();
    choose(next);
  };
  const save = (value: Folder[]) => {
    localStorage.setItem(folderKey, JSON.stringify(value));
    setFolders(value);
  };
  const addFolder = () => {
    if (!name.trim() || ['Listed', 'Unlisted', 'All', ...folders.map((f) => f.name)].includes(name.trim())) return;
    save([...folders, { name: name.trim(), items: selected.map((o) => resolveOriginOutpoint(o) ?? o.outpoint) }]);
    make(false);
    rename('');
    select(false);
    clear();
  };
  const membership = (outpoints: string[]) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Add to folder"
        className="grid size-10 place-items-center rounded-full bg-surface"
      >
        <FolderPlus size={18} />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        {folders.map((f) => {
          const checked = outpoints.every((id) => f.items.includes(id));
          return (
            <DropdownMenuCheckboxItem
              key={f.name}
              checked={checked}
              className="min-h-11 pl-3"
              onSelect={() => {
                if (checked && current === f) resetResults();
                save(
                  folders.map((other) =>
                    other !== f
                      ? other
                      : {
                          ...f,
                          items: checked
                            ? f.items.filter((id) => !outpoints.includes(id))
                            : [...new Set([...f.items, ...outpoints])],
                        },
                  ),
                );
              }}
            >
              {f.name}
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className={'min-h-0 flex-1 overflow-y-auto px-4 ' + (selected.length ? 'pb-28' : 'pb-6')}>
      <div className="flex items-center justify-between gap-1">
        <div className="mr-auto min-w-0">
          <h1 className="text-display text-[27px] leading-tight">Collection</h1>
        </div>
        <button
          aria-label="Refresh collection"
          className="grid size-10 place-items-center rounded-full bg-surface"
          onClick={() => {
            clear();
            refresh();
          }}
          disabled={loading}
        >
          <RefreshCw className={loading ? 'animate-spin' : ''} size={16} />
        </button>
        {selected.length > 0 &&
          folders.length > 0 &&
          membership(selected.map((o) => resolveOriginOutpoint(o) ?? o.outpoint))}
        <button
          aria-label="New folder"
          className="grid size-10 place-items-center rounded-full bg-surface"
          onClick={() => make(true)}
        >
          <FolderPlus size={17} />
        </button>
        <button
          aria-label="Select collectibles"
          aria-pressed={selecting}
          onClick={() => {
            select(!selecting);
            clear();
          }}
          className={'grid size-10 place-items-center rounded-full ' + (selecting ? 'bg-brand' : 'bg-surface')}
        >
          <CheckCheck size={17} />
        </button>
      </div>
      <label className="my-3 flex items-center gap-2 rounded-full bg-surface px-4 py-3 text-sm text-muted-foreground">
        <Search size={16} />
        <input
          aria-label="Search collection"
          placeholder="Search art, sets or outpoints"
          type="search"
          className="min-w-0 flex-1 text-white"
          value={search}
          onChange={(e) => {
            resetResults();
            pause(false);
            find(e.target.value);
          }}
        />
      </label>
      <div role="group" aria-label="Filter collection" className="flex flex-wrap gap-1.5">
        {filters.map(({ id, count }) => (
          <button
            key={id}
            onClick={() => filterFolder(id)}
            aria-label={id || 'All'}
            aria-description={count + ' matching collectibles loaded'}
            aria-pressed={folder === id}
            className={
              'flex min-h-9 min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 text-xs font-semibold ' +
              (folder === id ? 'bg-brand' : 'bg-surface-raised')
            }
          >
            <span className="truncate">{id || 'All'}</span>
            <span className="tabular-nums opacity-75">{count}</span>
          </button>
        ))}
      </div>
      <div className="my-3 flex items-center justify-between gap-1 text-xs text-muted-foreground">
        <span>
          {error
            ? 'Sync unavailable'
            : selecting
              ? selected.length + ' selected'
              : visible.length + ' collectible' + (visible.length === 1 ? '' : 's') + (hasMore ? ' loaded' : '')}
        </span>
        <div role="group" aria-label="Collection view" className="flex rounded-full bg-surface p-1">
          {views.map(([label, Icon]) => (
            <button
              key={label}
              aria-label={label}
              aria-pressed={view === label}
              onClick={() => {
                setView(label);
                select(false);
                clear();
              }}
              className={
                'grid size-10 place-items-center rounded-full ' +
                (label === view ? 'bg-brand' : 'text-muted-foreground')
              }
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
      {current && (
        <button
          className="mb-3 flex min-h-9 items-center gap-1 text-xs text-muted-foreground"
          onClick={() => {
            save(folders.filter((f) => f !== current));
            filterFolder('');
          }}
        >
          <Trash2 size={13} />
          Remove folder
        </button>
      )}
      {error ? (
        <p role="alert" className="my-5 rounded-3xl bg-surface p-6 text-center text-sm">
          Unable to load collectibles. Check your connection or wallet storage.{' '}
          <button
            className="text-brand-ink"
            onClick={() => {
              clear();
              refresh();
            }}
          >
            Retry
          </button>
          <button className="mx-auto mt-3 block text-brand-ink" onClick={() => handleSelect('settings', 'storage')}>
            Storage settings
          </button>
        </p>
      ) : null}
      {!error && !visible.length && (
        <div className="flex flex-col items-center gap-3 rounded-[1.7rem] bg-[radial-gradient(ellipse_at_top,#193b32,#141618_80%)] px-6 py-7 text-center">
          {entries.length ? (
            <Search size={36} className="text-brand-ink" />
          ) : (
            <img alt="" className="size-32 object-contain" src={emptyDeck} />
          )}
          <h2 className="text-xl">{entries.length ? 'No matches' : 'Your first collectible'}</h2>
          <p className="max-w-60 text-sm text-muted-foreground">
            {entries.length ? 'Try a different search or filter.' : 'Receive a 1Sat Ordinal to start your album.'}
          </p>
          {entries.length ? (
            <button
              className="min-h-11 rounded-full bg-surface-raised px-5 text-sm font-bold"
              onClick={() => {
                resetResults();
                choose('');
                find('');
              }}
            >
              Clear search and filters
            </button>
          ) : (
            <button
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold"
              onClick={() => handleSelect('bsv', 'receive')}
            >
              Receive into this deck
            </button>
          )}
        </div>
      )}
      {album && (
        <AlbumViewer
          key={folder + ':' + search + ':' + cards.length}
          account={{ name: account?.name ?? 'Yours', id: key }}
          items={cards}
          getCollection={series}
          remembered={page}
          setAlbumPage={(id, n) => remember({ [id]: n })}
          inspect={inspect}
          cover={(back) => (
            <Leaf sheet={false} className="justify-between bg-[#103127] p-5">
              <img
                src={cards[back ? cards.length - 1 : 0].image}
                className="absolute inset-0 size-full object-cover opacity-65"
                alt=""
              />
              <div className="absolute inset-0 bg-linear-to-t from-black via-transparent to-black/40" />
              <YoursLogo className="relative h-6 self-start" id={back ? 'back-cover' : 'front-cover'} />
              <div className="relative">
                <h2 className="truncate text-[28px]">{folder || account?.name}</h2>
                <p className="text-sm">
                  {cards.length} artworks · {back ? 'Back cover' : 'Swipe to open'}
                </p>
              </div>
            </Leaf>
          )}
        />
      )}
      <div className={view === 'List' ? 'flex flex-col gap-2' : 'grid grid-cols-2 gap-3'}>
        {rows.map(({ output, origin, name, card }) => {
          const marked = selected.some((o) => o.outpoint === output.outpoint);
          return (
            <button
              key={output.outpoint}
              className={
                'relative flex min-w-0 overflow-hidden rounded-[1.25rem] bg-surface text-left disabled:opacity-40 ' +
                (view === 'List' ? 'items-center' : 'flex-col') +
                (marked ? ' ring-2 ring-brand-ink' : '')
              }
              disabled={disabled(output)}
              aria-pressed={marked}
              onClick={() => {
                if (!selecting && card) inspect(card.id);
                else {
                  select(true);
                  toggle(output);
                }
              }}
            >
              <div className={view === 'List' ? 'size-16 shrink-0' : 'aspect-square w-full'}>
                <Ordinal theme={theme} output={output} url={urlFor(origin)} size="100%" isTransfer />
              </div>
              <span className="min-w-0 max-w-full p-3">
                <strong className="block truncate text-sm">{name}</strong>
                <span className="text-xs text-muted-foreground">
                  {output.tags?.includes('ordlock') ? 'Listed' : (card?.collection ?? getTagValue(output.tags, 'type'))}
                </span>
              </span>
              {marked && <Check className="absolute top-2 right-2 rounded-full bg-brand p-1" />}
            </button>
          );
        })}
      </div>
      {searching && (
        <button className="min-h-11 w-full rounded-full bg-surface" onClick={() => pause(true)}>
          Pause search · {outputs.length} checked
        </button>
      )}
      {hasMore && !searching && (
        <button
          disabled={loading}
          onClick={more}
          className="my-4 w-full rounded-2xl bg-surface p-3 text-sm font-semibold"
        >
          {query && paused ? 'Search next 50' : 'Load more'}
        </button>
      )}
      {inspecting && (
        <InspectArt
          cards={cards}
          initial={inspecting}
          close={() => inspect('')}
          action={(item) => (
            <button
              className="w-full rounded-full bg-brand p-3 font-semibold"
              onClick={() => {
                const output = visible.find((e) => e.output.outpoint === item.id)?.output;
                if (output) {
                  clear();
                  toggle(output);
                  select(true);
                }
                inspect('');
              }}
            >
              {visible.find((e) => e.output.outpoint === item.id)?.output.tags?.includes('ordlock')
                ? 'Select listed collectible'
                : 'Select for transfer or folder'}
            </button>
          )}
        />
      )}
      <Dialog open={making} onOpenChange={make}>
        <DialogContent className="z-[200] max-w-[min(90vw,24rem)]">
          <DialogTitle>New folder</DialogTitle>
          <DialogDescription>
            {selected.length
              ? 'Add ' + selected.length + ' selected collectibles.'
              : 'Use Select to add collectibles to this folder.'}{' '}
            Folders stay on this device.
          </DialogDescription>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              addFolder();
            }}
          >
            <input
              aria-label="Folder name"
              className="rounded-xl bg-surface-raised p-3"
              maxLength={40}
              autoFocus
              placeholder="Folder name"
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
            <button
              disabled={
                !name.trim() || ['Listed', 'Unlisted', 'All', ...folders.map((f) => f.name)].includes(name.trim())
              }
              className="rounded-full bg-brand p-3 font-semibold disabled:opacity-40"
            >
              Create folder
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
