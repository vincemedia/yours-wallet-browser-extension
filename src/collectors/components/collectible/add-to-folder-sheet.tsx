'use client';

import { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { NewFolderSheet } from '@/components/collection/new-folder-sheet';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { useApp, useDeckFolders } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * Filing collectibles onto your own shelves.
 *
 * Takes a list rather than one id, so the same sheet serves a single card and
 * a selection of forty. With several, a folder holding some of them shows a
 * dash rather than a tick, and the first tap files the rest in: the useful
 * reading of a half-full box is "finish filling it", not "empty it".
 */
export function AddToFolderSheet({
  open,
  onOpenChange,
  collectibleIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectibleIds: string[];
}) {
  const folders = useDeckFolders();
  const fileInFolder = useApp((s) => s.fileInFolder);
  const [creating, setCreating] = useState(false);

  const many = collectibleIds.length > 1;

  return (
    <>
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={many ? `Add ${collectibleIds.length} to folders` : 'Add to folders'}
        description="Your own shelves. A collectible can sit on as many as you like."
      >
        <div className="flex flex-col gap-1.5">
          {folders.map((folder) => {
            const held = collectibleIds.filter((id) => folder.items.includes(id)).length;
            const all = held === collectibleIds.length && held > 0;
            const some = held > 0 && !all;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => fileInFolder(folder.id, collectibleIds, !all)}
                className={cn(
                  'flex min-h-14 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors',
                  all || some ? 'bg-accent' : 'bg-surface hover:bg-secondary',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block overflow-hidden text-[0.95rem] font-semibold text-ellipsis whitespace-nowrap">
                    {folder.name}
                  </span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {folder.items.length} {folder.items.length === 1 ? 'item' : 'items'}
                    {folder.forTrade ? ' · for trade' : ''}
                    {some ? ` · ${held} of these` : ''}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full',
                    all || some ? 'bg-brand text-primary-foreground' : 'bg-secondary',
                  )}
                >
                  {all ? <Check className="size-3.5" /> : some ? <Minus className="size-3.5" /> : null}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-dashed border-border px-3.5 py-2.5 text-left text-muted-foreground transition-colors hover:text-foreground"
          >
            <Plus className="size-4" />
            <span className="text-[0.95rem] font-semibold">New folder</span>
          </button>
        </div>
      </BottomSheet>

      <NewFolderSheet
        open={creating}
        onOpenChange={setCreating}
        onCreated={(id) => fileInFolder(id, collectibleIds, true)}
      />
    </>
  );
}
