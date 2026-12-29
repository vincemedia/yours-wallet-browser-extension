'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Printer, Scissors, TriangleAlert } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import type { Slice } from '@/lib/key-slices';
import { printDocument } from '@/lib/print';
import { renderSliceCards, SLICE_TEMPLATES, type SliceCardInput, type SliceTemplateId } from '@/lib/slice-card';
import { cn } from '@/lib/utils';

/**
 * Printing the three slices.
 *
 * Deliberately the same screen as printing the phrase: same warning, same
 * template picker, same iframe previews of the identical document that goes to
 * the printer. Two backup media that behave differently is two things to learn.
 *
 * The previews are of slice one, with placeholder codes until the slices have
 * actually been revealed — a picker is browsing, and browsing is exactly when
 * the phone is being held at an angle other people can see.
 */

/** Stand-in codes, well-formed and belonging to nothing. */
const DUMMY: Slice[] = [1, 2, 3].map((x) => ({
  x,
  threshold: 2,
  total: 3,
  text: `Y1.2of3.${x}.${['XMPT-4K9B-RWQZ-7HJD-2VNS', 'GT5R-QBXW-8MKF-3JPZ-6HVD', '9WZN-KJ4T-PBXQ-5RMG-7FHS'][x - 1]}.0000`,
}));

export function PrintSlicesSheet({
  open,
  onOpenChange,
  slices,
  deck,
  handle,
  revealed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slices: Slice[];
  deck: string;
  handle: string;
  /** Whether the real codes are on screen. Previews stay fake until they are. */
  revealed: boolean;
}) {
  const [picked, setPicked] = useState<SliceTemplateId>('card');
  const [qrs, setQrs] = useState<(string | null)[]>([]);
  const [busy, setBusy] = useState(false);

  // One QR per slice, of the slice itself — that is the thing a camera has any
  // business reading here, and it is the difference between typing twenty-four
  // characters off a card and pointing a phone at it.
  const codes = slices.map((s) => s.text).join('|');
  useEffect(() => {
    let live = true;
    const texts = codes ? codes.split('|') : [];
    import('qrcode')
      .then((m) =>
        Promise.all(
          texts.map((text) =>
            m.default.toString(text, {
              type: 'svg',
              width: 300,
              margin: 0,
              errorCorrectionLevel: 'M',
            }),
          ),
        ),
      )
      .then((svgs) => live && setQrs(svgs))
      .catch(() => live && setQrs([]));
    return () => {
      live = false;
    };
  }, [codes]);

  const real: SliceCardInput = { slices, deck, handle, qrs, date: new Date().toISOString().slice(0, 10) };
  const shown: SliceCardInput = revealed ? real : { ...real, slices: DUMMY, qrs: [] };

  async function print() {
    setBusy(true);
    try {
      await printDocument(renderSliceCards(picked, real), `${deck} key slices`);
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
      title="Print your key slices"
      description="Three cards. Any two bring the deck back"
      className="h-[90dvh]"
    >
      <div className="flex flex-col gap-4 px-4 pb-6">
        <div className="flex items-start gap-3 rounded-2xl bg-warning/12 p-3.5 text-warning">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <p className="text-[0.8rem] leading-snug text-pretty">
            All three pages come off one printer in one stack, which is the only moment they are ever together. Separate
            them before you do anything else, and keep no two in the same place.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
          <Scissors className="mt-0.5 size-5 shrink-0 text-brand-ink" />
          <p className="text-[0.8rem] leading-snug text-pretty text-muted-foreground">
            One sheet per slice, three in the job. Each is a 63 by 88mm card with its own code and square, cut marks,
            and the instructions on the part you throw away.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {SLICE_TEMPLATES.map((t) => {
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
                <Preview template={t.id} input={shown} />
                <span className="text-[0.74rem] text-pretty text-muted-foreground">{t.blurb}</span>
              </button>
            );
          })}
        </div>

        <Button variant="brand" size="xl" className="w-full" disabled={busy || !slices.length} onClick={print}>
          <Printer className="size-4" />
          {busy ? 'Opening the printer' : `Print three ${picked === 'foil' ? 'foils' : 'cards'}`}
        </Button>

        <p className="px-1 text-center text-[0.72rem] text-pretty text-muted-foreground">
          The pages are built on this device and handed straight to your printer. Nothing is uploaded, and no code is
          ever put in a web address.
        </p>
      </div>
    </BottomSheet>
  );
}

/**
 * Page one of the document the printer gets, shrunk.
 *
 * An iframe rather than a React copy of the design: two renderers of one
 * layout drift, and the one that drifts is always the one nobody looked at
 * before pressing print.
 */
function Preview({ template, input }: { template: SliceTemplateId; input: SliceCardInput }) {
  const html = renderSliceCards(template, input, 0);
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
