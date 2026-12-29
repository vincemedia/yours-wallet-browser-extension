'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useApp } from '@/lib/stores/app-store';

/**
 * Making a shelf. Two decisions only — what it is called, and whether
 * everything in it is advertised as available to trade — because a folder with
 * six settings is a database table, not a shelf.
 */
export function NewFolderSheet({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (id: string) => void;
}) {
  const createFolder = useApp((s) => s.createFolder);
  const [name, setName] = useState('');
  const [forTrade, setForTrade] = useState(false);

  function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = createFolder(trimmed, { forTrade });
    setName('');
    setForTrade(false);
    onOpenChange(false);
    onCreated?.(id);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="New folder"
      description="Your own shelf, filled with anything from any set."
      autoFocus
    >
      <label className="flex flex-col gap-2">
        <span className="text-[0.78rem] font-medium text-muted-foreground">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Grails, trade binder, the hunt…"
          maxLength={40}
          className="h-13 w-full rounded-2xl bg-surface px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </label>

      <label className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary">
          <ArrowLeftRight className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.92rem] font-semibold">For trade</span>
          <span className="block text-[0.75rem] text-pretty text-muted-foreground">
            Everything filed here is shown as available when someone opens a swap.
          </span>
        </span>
        <Switch checked={forTrade} onCheckedChange={setForTrade} />
      </label>

      <Button variant="brand" size="xl" className="mt-1 w-full" disabled={!name.trim()} onClick={submit}>
        Create folder
      </Button>
    </BottomSheet>
  );
}
