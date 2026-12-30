import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUpRight, Heart, LifeBuoy, MessageCircle, Star, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { YoursMark } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { DISCORD_SUPPORT_URL, SNACKBAR_TIMEOUT } from '../utils/constants';
import { claimInvitation, takeImportInvitation } from '../utils/rating';

const reviews = 'https://chromewebstore.google.com/detail/yours-wallet/mlbnicldlpdimbjdcncnklfempedeipj/reviews';
const RatingContext = createContext<(reason: 'payment' | 'settings') => void>(() => {});
export const useRatingPrompt = () => useContext(RatingContext);

export function RatingProvider({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const [payment, setPayment] = useState<{ key: string }>();
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function show(manual: boolean) {
    if (!claimInvitation(manual)) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAnswer(null);
    setOpen(true);
  }

  useEffect(() => {
    const paid = payment?.key === key;
    const home = pathname === '/ord-wallet' || pathname === '/bsv-wallet';
    if (!paid && !(home && takeImportInvitation())) return;
    // Leave the receipt visible and stand down if the user starts another task.
    const timer = window.setTimeout(
      () => {
        if (
          document.hidden ||
          document.querySelector('dialog[open], [role="dialog"], [role="alertdialog"], [aria-busy="true"]')
        )
          return;
        show(false);
      },
      paid ? SNACKBAR_TIMEOUT + 250 : 1200,
    );
    const cancel = () => window.clearTimeout(timer);
    const events = ['pointerdown', 'keydown', 'wheel', 'visibilitychange'];
    for (const event of events) document.addEventListener(event, cancel, true);
    return () => {
      cancel();
      for (const event of events) document.removeEventListener(event, cancel, true);
    };
  }, [key, pathname, payment]);

  useEffect(() => {
    if (answer) heading.current?.focus({ preventScroll: true });
  }, [answer]);

  const close = () => setOpen(false);
  const title = !answer
    ? 'Do you enjoy the app?'
    : answer === 'yes'
      ? 'Glad you’re enjoying Yours!'
      : 'What could be better?';
  return (
    <RatingContext.Provider value={(reason) => (reason === 'settings' ? show(true) : setPayment({ key }))}>
      {children}
      <Drawer open={open} onOpenChange={setOpen} autoFocus>
        <DrawerContent
          className="mx-auto max-w-md z-[201] data-[vaul-drawer-direction=bottom]:rounded-t-[2rem] data-[vaul-drawer-direction=bottom]:max-h-[95dvh]"
          overlayClassName="z-[200] bg-black/40"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = opener.current;
            if (target?.isConnected && target !== document.body) target.focus({ preventScroll: true });
            else document.querySelector<HTMLElement>('nav [aria-current="page"]')?.focus({ preventScroll: true });
          }}
        >
          <div className="flex flex-col items-center overflow-y-auto px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
            <Button
              className="absolute right-3 top-3"
              size="icon-xl"
              variant="ghost"
              aria-label="Close"
              onClick={close}
            >
              <X className="size-5" />
            </Button>
            <div
              aria-hidden
              className="mb-4 grid size-16 shrink-0 place-items-center rounded-[1.4rem] border border-border bg-accent text-brand-ink"
            >
              {!answer ? (
                <YoursMark id="rating-mark" className="h-10" />
              ) : answer === 'yes' ? (
                <Heart size={30} fill="currentColor" />
              ) : (
                <MessageCircle size={32} />
              )}
            </div>
            <DrawerTitle asChild className="text-display text-balance text-[1.375rem] leading-tight">
              <h2 tabIndex={-1} ref={heading} className="outline-none">
                {title}
              </h2>
            </DrawerTitle>
            <DrawerDescription className="mb-5 mt-2 max-w-72 text-balance">
              {!answer
                ? 'Your answer is private. You can choose whether to post a review.'
                : answer === 'yes'
                  ? 'A quick, honest review helps others decide if Yours is right for them.'
                  : 'Leave a review or get help on Discord. Keep your keys and recovery words private.'}
            </DrawerDescription>
            {!answer ? (
              <div className="grid w-full grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  size="xl"
                  className="border-foreground/15 bg-foreground/5 font-semibold"
                  onClick={() => setAnswer('no')}
                >
                  <ThumbsDown /> No
                </Button>
                <Button
                  variant="secondary"
                  size="xl"
                  className="border-foreground/15 bg-foreground/5 font-semibold"
                  onClick={() => setAnswer('yes')}
                >
                  <ThumbsUp /> Yes
                </Button>
              </div>
            ) : (
              <>
                <Button asChild variant="brand" size="xl" className="w-full px-2 text-sm">
                  <a href={reviews} target="_blank" rel="noopener noreferrer" onClick={close}>
                    <Star /> Rate on Chrome Web Store <ArrowUpRight />
                  </a>
                </Button>
                {answer === 'no' && (
                  <Button asChild variant="secondary" size="xl" className="mt-2 w-full border-foreground/15 text-sm">
                    <a href={DISCORD_SUPPORT_URL} target="_blank" rel="noopener noreferrer" onClick={close}>
                      <LifeBuoy /> Get help on Discord <ArrowUpRight />
                    </a>
                  </Button>
                )}
              </>
            )}
            <Button variant="ghost" className="mt-2 h-11 w-full rounded-2xl text-muted-foreground" onClick={close}>
              Not now
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </RatingContext.Provider>
  );
}
