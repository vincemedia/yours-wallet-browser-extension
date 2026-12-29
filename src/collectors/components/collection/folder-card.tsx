'use client';

import Image from '@/image';
import Link from '@/link';
import { ArrowLeftRight, FolderOpen } from 'lucide-react';
import { FolderFan } from '@/components/collection/folder-fan';
import { getCollectible } from '@/lib/data/collections';
import { formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import type { Folder } from '@/lib/types';

/**
 * A user folder, drawn as a folder: a tab behind, the contents in front.
 *
 * It has to read as a different kind of object from a collection card, or the
 * two views collapse into one. The cover is whatever you filed first; an empty
 * one gets three cards from the catalogue, greyed and fanned out, which is a
 * shelf waiting for something rather than a dashed rectangle.
 */
export function FolderCard({ folder }: { folder: Folder }) {
  const cover = folder.coverId ? getCollectible(folder.coverId) : undefined;
  const value = valueOfIds(folder.items);

  return (
    <Link
      href={`/folder/${folder.id}`}
      className="group relative block transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.98]"
    >
      {/* the tab, peeking out behind the body */}
      <span aria-hidden className="absolute -top-1.5 left-2 h-6 w-20 rounded-t-xl bg-surface" />
      <div className="relative overflow-hidden rounded-[1.3rem] bg-surface-raised">
        <div className="relative aspect-[5/4] w-full overflow-hidden">
          {cover ? (
            <Image
              src={cover.thumb}
              alt=""
              fill
              sizes="(max-width: 448px) 50vw, 224px"
              className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.04]"
            />
          ) : (
            <FolderFan seed={folder.id} />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          {folder.forTrade ? (
            <span className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[0.6rem] font-bold text-primary-foreground">
              <ArrowLeftRight className="size-2.5" />
              Trade
            </span>
          ) : null}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="truncate text-[0.92rem] leading-tight font-bold text-white">{folder.name}</p>
              <p className="text-[0.7rem] text-white/70 tabular-nums">
                {folder.items.length} {folder.items.length === 1 ? 'item' : 'items'}
              </p>
            </div>
            <FolderOpen className="size-4 shrink-0 text-white/60" />
          </div>
        </div>
        <div className="px-3 py-2.5">
          <p className="text-[0.62rem] font-medium tracking-wide text-muted-foreground uppercase">Value</p>
          <p className="text-[1.05rem] leading-none font-bold tabular-nums">
            {formatUsd(value.usd, { compact: true })}
          </p>
        </div>
      </div>
    </Link>
  );
}
