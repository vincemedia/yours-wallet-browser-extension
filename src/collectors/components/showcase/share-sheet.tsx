'use client';
import { copyDemo, demoLink } from '@/lib/demo-links';

import { useState, useEffect } from 'react';
import Image from '@/image';

import { Check, Download, Link2, Share2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';

// The extension has no Open Graph server. Render the downloadable card locally.
function renderCard(name: string, handle: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d')!;
  const fill = ctx.createLinearGradient(0, 0, 1200, 630);
  fill.addColorStop(0, '#09271c');
  fill.addColorStop(1, '#11161d');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1200, 630);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(1020, 560);
    ctx.rotate(-0.88 + i * 0.24);
    ctx.beginPath();
    ctx.roundRect(-115, -425, 268, 425, 32);
    ctx.fillStyle = ['#116d48', '#209460', '#34d399', '#94fb97', '#19bb84', '#11543e'][i];
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a1ff8b';
  ctx.font = '700 36px Outfit,sans-serif';
  ctx.fillText('Yours  /  Demo', 55, 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 78px Outfit,sans-serif';
  ctx.fillText(name, 55, 308, 575);
  ctx.font = '500 38px Outfit,sans-serif';
  ctx.fillStyle = '#b8cec7';
  ctx.fillText('@' + handle, 55, 385, 490);
  return canvas.toDataURL('image/png');
}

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
  const [card, setCard] = useState('');
  useEffect(() => {
    if (open) setCard(renderCard(name, handle));
  }, [open, name, handle]);
  const url = demoLink('/u/' + encodeURIComponent(handle));
  async function copy() {
    if (await copyDemo(url, 'Local demo link copied')) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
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
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) void copy();
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Share your showcase"
      description="Demo links open in this Chrome profile only. Save the card to share it elsewhere."
    >
      <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-2xl bg-surface">
        {card && <Image src={card} alt={'Demo showcase for ' + name} fill className="object-cover" />}
      </div>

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
