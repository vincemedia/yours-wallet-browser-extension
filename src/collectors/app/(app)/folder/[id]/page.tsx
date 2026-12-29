'use client';

import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeftRight, CheckCheck, FolderMinus, FolderPlus, Pencil, Printer, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { AddToFolderSheet } from '@/components/collectible/add-to-folder-sheet';
import { RevealGrid } from '@/components/collectible/reveal-grid';
import { SelectionBar } from '@/components/collection/selection-bar';
import { EmptyState } from '@/components/empty-state';
import { PrintSheet } from '@/components/collectible/print-sheet';
import { Screen } from '@/components/shell/screen';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { getCollectible } from '@/lib/data/collections';
import { formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import { useApp, useDeckFolders } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useSelection } from '@/lib/use-selection';
import { useRouter } from '@/navigation';
import type { Collectible } from '@/lib/types';

/**
 * One of your own shelves.
 *
 * A folder can hold anything from any set, so the grid is mixed and crops
 * square. The For trade switch lives at the top rather than in a settings
 * sheet, because it is the one property of a folder that changes what other
 * people can see.
 */
export default function FolderPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const router = useRouter();
  const account = useAccount();
  const folders = useDeckFolders();
  const setFolderTrade = useApp((s) => s.setFolderTrade);
  const renameFolder = useApp((s) => s.renameFolder);
  const deleteFolder = useApp((s) => s.deleteFolder);
  const fileInFolder = useApp((s) => s.fileInFolder);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [filing, setFiling] = useState(false);
  const [printing, setPrinting] = useState(false);
  const selection = useSelection();

  const folder = folders.find((f) => f.id === id);
  if (!folder) return <Navigate replace to="/collection" />;

  const items = folder.items.map(getCollectible).filter(Boolean) as Collectible[];
  const value = valueOfIds(folder.items);

  return (
    <Screen
      back="/collection"
      title={folder.name}
      eyebrow={`${items.length} ${items.length === 1 ? 'item' : 'items'} · ${formatUsd(value.usd)}`}
      action={
        <span className="flex items-center gap-2">
          {items.length ? (
            <Button
              variant={selection.active ? 'brand' : 'secondary'}
              size="icon-xl"
              aria-label={selection.active ? 'Stop selecting' : 'Select collectibles'}
              aria-pressed={selection.active}
              onClick={() => (selection.active ? selection.stop() : selection.start())}
            >
              <CheckCheck className="size-[1.05rem]" />
            </Button>
          ) : null}
          {items.length ? (
            <Button
              variant="secondary"
              size="icon-xl"
              aria-label="Print a binder page"
              onClick={() => setPrinting(true)}
            >
              <Printer className="size-[1.05rem]" />
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="icon-xl"
            aria-label="Edit folder"
            onClick={() => {
              setDraft(folder.name);
              setEditing(true);
            }}
          >
            <Pencil className="size-[1.05rem]" />
          </Button>
        </span>
      }
    >
      <div className="flex flex-col gap-4 px-4 pt-2">
        <label className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background">
            <ArrowLeftRight className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-semibold">For trade</span>
            <span className="block text-[0.74rem] text-pretty text-muted-foreground">
              {/* Parallel halves, so the switch reads as one sentence with two
                  endings rather than two unrelated facts. */}
              {folder.forTrade ? 'Anyone opening a swap with you sees these.' : 'Only you can see these.'}
            </span>
          </span>
          <Switch checked={folder.forTrade} onCheckedChange={(next) => setFolderTrade(folder.id, next)} />
        </label>

        {items.length === 0 ? (
          <EmptyState
            title="An empty shelf"
            body="File one from its own card, or pick several at once from your collection."
            action={{ label: 'Browse your collection', href: '/collection' }}
            compact
          />
        ) : (
          <RevealGrid items={items} ownedIds={account.ownedIds} density={2} selection={selection} />
        )}
      </div>

      <AddToFolderSheet open={filing} onOpenChange={setFiling} collectibleIds={selection.ids} />

      <AnimatePresence>
        {selection.active ? (
          <SelectionBar
            count={selection.count}
            total={items.length}
            onSelectAll={() => selection.toggleAll(items.map((i) => i.id))}
            onDone={selection.stop}
            actions={[
              {
                icon: FolderMinus,
                label: 'Take out',
                tone: 'destructive',
                onSelect: () => {
                  const n = selection.count;
                  fileInFolder(folder.id, selection.ids, false);
                  selection.stop();
                  toast.info(`${n} taken out of ${folder.name}`, {
                    description: 'Still in your collection.',
                  });
                },
              },
              { icon: FolderPlus, label: 'Add to folder', onSelect: () => setFiling(true) },
            ]}
          />
        ) : null}
      </AnimatePresence>

      <BottomSheet open={editing} onOpenChange={setEditing} title="Edit folder" autoFocus>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={40}
          className="h-13 w-full rounded-2xl bg-surface px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <Button
          variant="brand"
          size="xl"
          className="w-full"
          disabled={!draft.trim()}
          onClick={() => {
            renameFolder(folder.id, draft.trim());
            setEditing(false);
          }}
        >
          Save
        </Button>
        <Button
          variant="destructive"
          size="xl"
          className="w-full"
          onClick={() => {
            deleteFolder(folder.id);
            setEditing(false);
            toast.success('Folder deleted', { description: folder.name });
            router.replace('/collection');
          }}
        >
          <Trash2 className="size-4" />
          Delete folder
        </Button>
        <p className="text-center text-[0.72rem] text-balance text-muted-foreground">
          Deleting a folder does not touch what is in it.
        </p>
      </BottomSheet>
      <PrintSheet open={printing} onOpenChange={setPrinting} items={items} title={folder.name} deck={account.name} />
    </Screen>
  );
}
