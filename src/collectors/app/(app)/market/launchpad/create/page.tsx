'use client';
import { useScreenTimeout } from '@/lib/use-screen-timeout';

import { useEffect, useRef, useState } from 'react';
import Image from '@/image';
import { useRouter } from '@/navigation';
import { toast } from 'sonner';
import { ImagePlus, RefreshCw, Rocket, X } from 'lucide-react';
import { Range } from '@/components/ui/range';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { useAccount } from '@/lib/use-account';

/**
 * Launching a set.
 *
 * Four decisions — name, supply, price, royalty — and a preview that updates as
 * you type. A creator flow that asks for fifteen fields before showing anything
 * is a flow that gets abandoned at field four.
 */
export default function CreateCollectionPage() {
  const later = useScreenTimeout();
  const router = useRouter();
  const account = useAccount();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [supply, setSupply] = useState(500);
  const [price, setPrice] = useState(0.05);
  const [royalty, setRoyalty] = useState(3);
  const [allowlist, setAllowlist] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [cover, setCover] = useState<{ url: string; name: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  // The preview is an object URL, which the browser keeps alive until it is
  // told not to. Dropped when it is replaced and when the screen goes.
  useEffect(
    () => () => {
      if (cover) URL.revokeObjectURL(cover.url);
    },
    [cover],
  );

  function take(chosen: File | undefined) {
    if (!chosen) return;
    if (!chosen.type.startsWith('image/')) {
      toast.error('That is not an image');
      return;
    }
    setCover((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return { url: URL.createObjectURL(chosen), name: chosen.name };
    });
  }

  const gross = supply * price;

  function launch() {
    setLaunching(true);
    later(() => {
      toast.success('Collection created', {
        description: `${name} · ${supply.toLocaleString()} at ${formatBsv(price)} BSV`,
      });
      router.push('/market/launchpad');
    }, 1400);
  }

  if (launching) {
    return (
      <Screen back="/market/launchpad" title="Launching">
        <div className="flex flex-col items-center gap-5 px-6 pt-28 text-center">
          <AnimatedMark className="h-20" cycle="1.6s" id="launch-grow" label="Launching" />
          <p className="text-display text-[1.4rem]">{name || 'Your collection'}</p>
          <p className="text-sm text-muted-foreground">
            Inscribing the collection and reserving {supply.toLocaleString()} ordinals…
          </p>
        </div>
      </Screen>
    );
  }

  return (
    <Screen back="/market/launchpad" title="Launch a collection" eyebrow={account.name}>
      <div className="flex flex-col gap-5 px-4 pt-2">
        {/* The picture never leaves the device — there is nothing to upload to
            — but a creator flow that cannot show you your own cover is a flow
            you cannot judge. Object URL in, preview out. */}
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {cover ? (
          <div className="relative aspect-[5/3] w-full overflow-hidden rounded-[1.5rem] bg-surface">
            <Image
              src={cover.url}
              alt=""
              fill
              unoptimized
              sizes="(max-width: 448px) 92vw, 412px"
              className="object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent"
            />
            <p className="absolute bottom-3 left-4 max-w-[60%] overflow-hidden text-[0.74rem] font-medium text-ellipsis whitespace-nowrap text-white/85">
              {cover.name}
            </p>
            <div className="absolute top-3 right-3 flex gap-2">
              <button
                type="button"
                aria-label="Choose a different cover"
                onClick={() => file.current?.click()}
                className="flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
              >
                <RefreshCw className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Remove the cover"
                onClick={() => setCover(null)}
                className="flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => file.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              take(e.dataTransfer.files?.[0]);
            }}
            className="flex aspect-[5/3] w-full flex-col items-center justify-center gap-2 rounded-[1.5rem] border border-dashed border-border bg-surface text-muted-foreground transition-colors hover:text-foreground"
          >
            <ImagePlus className="size-7" />
            <span className="text-[0.88rem] font-semibold">Upload the cover</span>
            <span className="text-[0.72rem]">PNG, JPG or WebP · square works best</span>
          </button>
        )}

        <Field label="Name">
          <Prompting
            value={name}
            onChange={setName}
            ask="What is the set called?"
            example="e.g. Beasts of Blossom"
            maxLength={48}
          />
        </Field>

        <Field label="Description">
          <Prompting
            value={description}
            onChange={setDescription}
            ask="What is it, and why should anybody collect it?"
            example="e.g. Twenty-three creatures grown from one seed, each minted once and never again."
            maxLength={400}
            lines={3}
          />
        </Field>

        <Field label="Supply" hint={`${supply.toLocaleString()} pieces`}>
          <Range min={10} max={5000} step={10} value={supply} onChange={setSupply} label="Supply" />
        </Field>

        <Field label="Mint price" hint={`${formatBsv(price)} BSV · ${formatUsd(usd(price))}`}>
          <Range min={0.001} max={2} step={0.001} value={price} onChange={setPrice} label="Mint price" />
        </Field>

        <Field label="Royalty" hint={`${royalty}% of every resale, forever`}>
          <Range min={0} max={10} step={0.5} value={royalty} onChange={setRoyalty} label="Royalty" />
        </Field>

        <label className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-semibold">Allowlist first</span>
            <span className="block text-[0.74rem] text-pretty text-muted-foreground">
              Followers get an hour before it opens to everyone.
            </span>
          </span>
          <Switch checked={allowlist} onCheckedChange={setAllowlist} />
        </label>

        <dl className="flex flex-col gap-1.5 rounded-2xl bg-accent/60 p-3.5 text-[0.85rem]">
          <Row label="If it sells out" value={`${formatBsv(gross)} BSV`} />
          <Row label="In dollars" value={formatUsd(usd(gross))} />
          <Row label="Royalties to" value={account.handle} />
        </dl>

        <Button variant="brand" size="xl" className="w-full" disabled={!name.trim()} onClick={launch}>
          <Rocket className="size-4" />
          Launch collection
        </Button>
      </div>
    </Screen>
  );
}

/**
 * How far along a range is, as a percentage the track can paint with.
 *
 * The browser will not tell CSS where the thumb is, so the component has to.
 */
/**
 * A field that asks, then shows its working.
 *
 * Empty and idle it asks the question; the moment you are in it the question
 * has been answered by being there, so the watermark becomes an example of
 * what a good answer looks like. Nobody was ever helped by "What is the set
 * called?" while typing the name of a set.
 */
function Prompting({
  value,
  onChange,
  ask,
  example,
  maxLength,
  lines,
}: {
  value: string;
  onChange: (next: string) => void;
  ask: string;
  example: string;
  maxLength: number;
  /** Rows, for the fields that want a box rather than a line. */
  lines?: number;
}) {
  const [focused, setFocused] = useState(false);
  const shared = {
    value,
    maxLength,
    placeholder: focused ? example : ask,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    className:
      'w-full rounded-2xl bg-surface outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
  };

  return lines ? (
    <textarea {...shared} rows={lines} className={`${shared.className} resize-none p-4 text-[0.95rem]`} />
  ) : (
    <input {...shared} className={`${shared.className} h-13 px-4 text-base`} />
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between gap-2 px-0.5">
        <span className="text-[0.78rem] font-medium text-muted-foreground">{label}</span>
        {hint ? <span className="text-[0.78rem] font-semibold tabular-nums">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
