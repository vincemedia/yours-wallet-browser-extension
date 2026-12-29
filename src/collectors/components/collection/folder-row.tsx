'use client';

import Link from '@/link';
import { ArrowLeftRight, FolderOpen } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { Tint } from '@/components/tint';
import { getCollectible } from '@/lib/data/collections';
import { formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import type { Folder } from '@/lib/types';

/**
 * A folder, as a line.
 *
 * The list form of the shelf, so the view toggle means the same thing on every
 * tab it is shown on. An empty folder gets the icon rather than the fan: three
 * greyed cards are an atmosphere for a card and clutter at this height.
 *
 * Tinted from whatever is on the front of it, the way every other row in the
 * app that stands for a pile of artwork is — the list is a different shape
 * from the grid, not a different product.
 */
export function FolderRow({ folder }: { folder: Folder }) {
  const cover = folder.coverId ? getCollectible(folder.coverId) : undefined;
  const value = valueOfIds(folder.items);

  return (
    <Tint stops={cover?.palette.stops} intensity={0.35}>
      <Link
        href={`/folder/${folder.id}`}
        className="flex items-center gap-3 rounded-2xl bg-[var(--tint-raised)] p-2.5 pr-4 transition-colors active:bg-[var(--tint-surface)]"
      >
        {cover ? (
          <Thumb
            src={cover.thumb}
            width={cover.width}
            height={cover.height}
            sizes="48px"
            radius="rounded-xl"
            className="size-12"
          />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--tint-surface)]">
            <FolderOpen className="size-5 text-[var(--tint-muted-foreground)]" />
          </span>
        )}

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="min-w-0 overflow-hidden text-[0.92rem] leading-tight font-semibold text-ellipsis whitespace-nowrap">
              {folder.name}
            </span>
            {folder.forTrade ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand px-1.5 py-0.5 text-[0.56rem] font-bold text-primary-foreground">
                <ArrowLeftRight className="size-2" />
                Trade
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block text-[0.72rem] text-[var(--tint-muted-foreground)] tabular-nums">
            {folder.items.length} {folder.items.length === 1 ? 'item' : 'items'}
          </span>
        </span>

        <span className="shrink-0 text-[0.88rem] font-bold text-[var(--tint-foreground)] tabular-nums">
          {formatUsd(value.usd, { compact: true })}
        </span>
      </Link>
    </Tint>
  );
}
