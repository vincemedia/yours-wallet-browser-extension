'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Printer, TriangleAlert } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { printDocument } from '@/lib/print';
import { renderSeedCard, TEMPLATES, type CardInput, type TemplateId } from '@/lib/seed-card';
import { cn } from '@/lib/utils';

/**
 * Printing the phrase, as something a collector would keep.
 *
 * Paper is the advice everybody gives and nobody follows, because the artefact
 * is an A4 sheet with a list on it: it looks like nothing, so it ends up in a
 * drawer or a bin. The one thing this audience reliably keeps, sleeves and
 * files, is a card — so the backup is a card.
 *
 * Every template is previewed from the identical markup that gets printed, in
 * an iframe, so there is no second renderer to disagree with the first. The
 * previews use placeholder words until the phrase has been revealed: a picker
 * is browsing, and browsing is exactly when somebody is holding the phone at
 * an angle other people can see.
 */

const DUMMY = [
  'atlas',
  'velvet',
  'ember',
  'quartz',
  'harbour',
  'meadow',
  'cinder',
  'ripple',
  'lantern',
  'orchid',
  'cobalt',
  'summit',
];

export function PrintSeedSheet({
  open,
  onOpenChange,
  words,
  deck,
  handle,
  revealed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  words: string[];
  deck: string;
  handle: string;
  /** Whether the real phrase is on screen. Previews stay fake until it is. */
  revealed: boolean;
}) {
  const [picked, setPicked] = useState<TemplateId>('card');
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The QR is the handle, not the phrase. A scannable seed is a seed anybody
  // with a camera in the room has taken a copy of.
  useEffect(() => {
    let live = true;
    import('qrcode')
      .then((m) =>
        m.default.toString(handle, {
          type: 'svg',
          width: 180,
          margin: 0,
          errorCorrectionLevel: 'M',
        }),
      )
      .then((svg) => live && setQr(svg))
      .catch(() => live && setQr(null));
    return () => {
      live = false;
    };
  }, [handle]);

  const input: CardInput = {
    words: revealed ? words : DUMMY,
    deck,
    handle,
    qr,
    date: new Date().toISOString().slice(0, 10),
  };

  async function print() {
    setBusy(true);
    try {
      await printDocument(renderSeedCard(picked, { ...input, words }), `${deck} recovery`);
      onOpenChange(false);
    } catch {
      toast.error('That did not reach the printer', {
        description: 'Your browser may have blocked the dialogue.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Print your phrase"
      description="A card you can sleeve, not a sheet you will lose"
      className="h-[90dvh]"
    >
      <div className="flex flex-col gap-4 px-4 pb-6">
        <div className="flex items-start gap-3 rounded-2xl bg-warning/12 p-3.5 text-warning">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <p className="text-[0.8rem] leading-snug text-pretty">
            Printing puts the account on paper. Use a printer you own, take the page off it, and keep it somewhere a
            flood would not reach both it and your phone.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {TEMPLATES.map((t) => {
            const on = picked === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(t.id)}
                className={cn(
                  'flex flex-col gap-2.5 rounded-[1.4rem] p-3 text-left transition-colors',
                  on ? 'bg-accent ring-2 ring-[var(--brand-mint)]' : 'bg-surface hover:bg-secondary',
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[0.92rem] font-semibold">{t.name}</span>
                  {on ? (
                    <span className="text-[0.68rem] font-bold tracking-wide text-brand-ink uppercase">Picked</span>
                  ) : null}
                </div>
                <Preview template={t.id} input={input} />
                <span className="text-[0.74rem] text-pretty text-muted-foreground">{t.blurb}</span>
              </button>
            );
          })}
        </div>

        <Button variant="brand" size="xl" className="w-full" disabled={busy} onClick={print}>
          <Printer className="size-4" />
          {busy ? 'Opening the printer' : `Print the ${TEMPLATES.find((t) => t.id === picked)?.name.toLowerCase()}`}
        </Button>

        <p className="px-1 text-center text-[0.72rem] text-pretty text-muted-foreground">
          The page is built on this device and handed straight to your printer. Nothing is uploaded, and the words are
          never put in a web address.
        </p>
      </div>
    </BottomSheet>
  );
}

/**
 * The same document the printer gets, shrunk.
 *
 * An iframe rather than a React copy of the design: two renderers of one
 * layout drift, and the one that drifts is always the one nobody looked at
 * before pressing print.
 */
function Preview({ template, input }: { template: TemplateId; input: CardInput }) {
  const html = renderSeedCard(template, input);
  return (
    <span className="relative block aspect-[210/150] w-full overflow-hidden rounded-xl bg-white">
      <iframe
        title={`${template} preview`}
        aria-hidden
        srcDoc={html}
        scrolling="no"
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
        style={{ width: '794px', height: '567px', transform: 'scale(0.47)' }}
      />
    </span>
  );
}
