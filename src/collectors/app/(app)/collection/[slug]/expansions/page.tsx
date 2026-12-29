'use client';

import { useState } from 'react';
import { notFound } from '@/navigation';
import { ExpansionCard } from '@/components/collection/expansion-card';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { SearchField } from '@/components/shell/search-field';
import { Stagger, StaggerItem } from '@/components/stagger';
import { Tint, TintWash } from '@/components/tint';
import { getCollection } from '@/lib/data/collections';
import { useAccount } from '@/lib/use-account';

/**
 * Every release of one set.
 *
 * A set with seven expansions is seven decisions before it is one grid, and
 * the grid cannot make them: "Generation 4" and "Elemental Warfare" are things
 * you go looking for by name. This is that screen, and every tile is a way
 * back into the collection with one release already filtered.
 *
 * Newest first, because the one you are still filling is almost always the
 * most recent one.
 */
export default function ExpansionsPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const collection = getCollection(slug);
  const account = useAccount();
  const [query, setQuery] = useState('');

  if (!collection?.expansions?.length) notFound();

  const needle = query.trim().toLowerCase();
  const expansions = collection.expansions.filter(
    (e) => !needle || e.name.toLowerCase().includes(needle) || e.code.toLowerCase().includes(needle),
  );

  const held = new Map<string, number>();
  for (const item of collection.items) {
    if (!item.expansion || !account.ownedIds.has(item.id)) continue;
    held.set(item.expansion, (held.get(item.expansion) ?? 0) + 1);
  }

  return (
    <Tint stops={collection.palette.stops} intensity={1}>
      <div className="relative min-h-dvh bg-[var(--tint-bg)] text-[var(--tint-foreground)]">
        <TintWash height="60vh" />
        <Screen
          back={`/collection/${collection.slug}`}
          title="Expansions"
          eyebrow={collection.name}
          sticky={
            <div className="px-4">
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder={`Search ${collection.expansions.length} expansions`}
                className="[&_input]:bg-[var(--tint-surface)]"
              />
            </div>
          }
        >
          <div className="flex flex-col gap-4 px-4 pt-2">
            <p className="text-[0.8rem] text-pretty text-[var(--tint-muted-foreground)]">
              {collection.items.length} cards across {collection.expansions.length} releases, each one minted on its
              own.
            </p>

            {expansions.length === 0 ? (
              <EmptyState
                title="No expansion by that name"
                body="Try the set code instead, the three letters a card prints in its corner."
                compact
              />
            ) : (
              <Stagger className="grid grid-cols-2 gap-3">
                {expansions.map((expansion, i) => (
                  <StaggerItem key={expansion.slug} index={i}>
                    <ExpansionCard
                      expansion={expansion}
                      owned={held.get(expansion.slug) ?? 0}
                      priority={i < 2}
                      href={`/collection/${collection.slug}?expansion=${expansion.slug}`}
                    />
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>
        </Screen>
      </div>
    </Tint>
  );
}
