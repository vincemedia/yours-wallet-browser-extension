'use client';

import { SamplePreview as Stage } from '@/components/settings/sample-preview';
import { useEffect, useState } from 'react';
import { Screen } from '@/components/shell/screen';
import { sliceWords } from '@/lib/key-slices';
import { renderSeedCard, TEMPLATES, type CardInput } from '@/lib/seed-card';
import { renderSliceCards, SLICE_TEMPLATES, type SliceCardInput } from '@/lib/slice-card';
import { useAccount } from '@/lib/use-account';

/**
 * The five seed cards, full size, side by side.
 *
 * Part of the demo bench rather than the product: it exists so the templates
 * can be looked at properly before one is chosen, which a 150px preview in a
 * bottom sheet does not allow.
 *
 * Placeholder words, and deliberately twelve that no deck draws: a gallery
 * that happened to print a real phrase would be a screen anybody could read a
 * deck off, and these started life as exactly that by coincidence — the first
 * twelve of the list in the order the default deck happens to draw them.
 */

const WORDS = [
  'signal',
  'quartz',
  'orchard',
  'tundra',
  'velvet',
  'ravine',
  'cipher',
  'nimbus',
  'kindle',
  'saffron',
  'pewter',
  'thimble',
];

/**
 * Three slices of the placeholder phrase, keyed on nothing any deck uses.
 *
 * Real arithmetic over fake words: the codes on the bench recombine into the
 * twelve above and into nothing anybody owns.
 */
const SLICES = sliceWords(WORDS, 'demo-bench');

export default function SeedCardsPage() {
  const account = useAccount();
  const [qr, setQr] = useState<string | null>(null);
  const [sliceQrs, setSliceQrs] = useState<(string | null)[]>([]);

  useEffect(() => {
    let live = true;
    import('qrcode')
      .then(async (m) => {
        const one = (text: string) =>
          m.default.toString(text, {
            type: 'svg',
            width: 300,
            margin: 0,
            errorCorrectionLevel: 'M' as const,
          });
        return {
          handle: await one(account.handle),
          slices: await Promise.all(SLICES.map((s) => one(s.text))),
        };
      })
      .then(({ handle, slices }) => {
        if (!live) return;
        setQr(handle);
        setSliceQrs(slices);
      })
      .catch(() => {
        if (!live) return;
        setQr(null);
        setSliceQrs([]);
      });
    return () => {
      live = false;
    };
  }, [account.handle]);

  const input: CardInput = {
    words: WORDS,
    deck: account.name,
    handle: account.handle,
    qr,
    date: new Date().toISOString().slice(0, 10),
  };

  const sliceInput: SliceCardInput = {
    slices: SLICES,
    deck: account.name,
    handle: account.handle,
    qrs: sliceQrs,
    date: new Date().toISOString().slice(0, 10),
  };

  return (
    <Screen back="/settings/dev" title="Backup card templates" eyebrow="Demo bench">
      <div className="flex flex-col gap-6 px-4 pt-2 pb-10">
        <p className="text-[0.82rem] text-pretty text-muted-foreground">
          These templates use sample words. To save a printable example, open Keys and backup in Demo.
        </p>

        <h2 className="text-[0.76rem] font-bold tracking-wide text-muted-foreground uppercase">Twelve words</h2>

        {TEMPLATES.map((t) => (
          <section key={t.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 px-0.5">
              <h3 className="text-[1rem] font-bold">{t.name}</h3>
              <span className="font-mono text-[0.68rem] text-muted-foreground">{t.id}</span>
            </div>
            <p className="px-0.5 text-[0.76rem] text-pretty text-muted-foreground">{t.blurb}</p>
            <Stage title={t.name} html={renderSeedCard(t.id, input)} />
          </section>
        ))}

        <h2 className="mt-2 text-[0.76rem] font-bold tracking-wide text-muted-foreground uppercase">
          Key slices &mdash; any two of three
        </h2>
        <p className="text-[0.82rem] text-pretty text-muted-foreground">Each sample has three pages, one per slice.</p>

        {SLICE_TEMPLATES.map((t) => (
          <section key={t.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 px-0.5">
              <h3 className="text-[1rem] font-bold">{t.name}</h3>
              <span className="font-mono text-[0.68rem] text-muted-foreground">{t.id}</span>
            </div>
            <p className="px-0.5 text-[0.76rem] text-pretty text-muted-foreground">{t.blurb}</p>
            {SLICES.map((slice, i) => (
              <Stage key={slice.x} title={`${t.name} slice ${slice.x}`} html={renderSliceCards(t.id, sliceInput, i)} />
            ))}
          </section>
        ))}
      </div>
    </Screen>
  );
}
