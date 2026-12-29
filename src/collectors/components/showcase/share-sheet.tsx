'use client';

import { useState } from 'react';
import Image from '@/image';
import { toast } from 'sonner';
import { Check, Download, Link2, Share2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';

/**
 * Sending your showcase.
 *
 * The page was built to be sent and had no way of sending itself: no share
 * action anywhere on it, and a link preview that was the app's own generic
 * card. Both ends of that are fixed here — this is the action, and
 * `app/u/[handle]/opengraph-image.tsx` is the card.
 *
 * What the sheet shows is the card itself, fetched from the same route a chat
 * window will fetch it from. A mock-up of a link preview is a drawing of a
 * thing that might be true; this is the thing. It doubles as the download, so
 * a collector who would rather post a picture than a link has one.
 */
export function ShowcaseShareSheet({
  open,
  onOpenChange,
  handle,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Bare, no domain. */
  handle: string;
  name: string;
}) {
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const card = `/u/${encodeURIComponent(handle)}/opengraph-image`;
  const url = typeof window === 'undefined' ? '' : `${window.location.origin}/u/${encodeURIComponent(handle)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Link copied', { description: url.replace(/^https?:\/\//, '') });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Could not copy');
    }
  }

  async function share() {
    if (!navigator.share) {
      void copy();
      return;
    }
    try {
      await navigator.share({
        title: `${name} on Yours`,
        text: `Have a look at what ${name} is collecting.`,
        url,
      });
    } catch {
      /* the user dismissed the share sheet */
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Share your showcase"
      description="This is what turns up wherever you paste the link."
    >
      <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-2xl bg-surface">
        {/* Unoptimised on purpose: the point is the bytes a chat window will
            actually get, not a resampled copy of them. */}
        <Image
          src={card}
          alt={`The link preview for ${name}`}
          fill
          unoptimized
          sizes="(max-width: 448px) 92vw, 412px"
          className={`object-cover transition-opacity duration-[var(--dur-base)] ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setLoaded(true)}
        />
      </div>

      <p className="px-1 font-mono text-[0.76rem] break-all text-muted-foreground">{url || `yours.org/u/${handle}`}</p>

      <div className="flex gap-2">
        <Button variant="brand" size="xl" className="flex-1" onClick={share}>
          <Share2 className="size-4" />
          Share
        </Button>
        <Button
          variant="secondary"
          size="icon-xl"
          className="size-13 rounded-2xl"
          aria-label="Copy link"
          onClick={copy}
        >
          {copied ? <Check className="size-[1.1rem]" /> : <Link2 className="size-[1.1rem]" />}
        </Button>
        <Button variant="secondary" size="icon-xl" className="size-13 rounded-2xl" aria-label="Save the card" asChild>
          <a href={card} download={`${handle}-yours.png`}>
            <Download className="size-[1.1rem]" />
          </a>
        </Button>
      </div>
    </BottomSheet>
  );
}
