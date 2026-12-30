import { useRef, useEffect } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useServiceContext } from '../hooks/useServiceContext';
import type { Theme } from '../theme.types';

export type SendLineItem = {
  address: string;
  amount: string; // pre-formatted display string (e.g. "0.005 BSV", "$1.50 MNEE", "100 TOKEN")
};

export type SendConfirmationProps = {
  show: boolean;
  theme: Theme;
  icon?: string; // token/asset icon URL
  lineItems: SendLineItem[];
  notice?: string;
  prepare?: boolean;
  cost?: import('../utils/reviewedPayment').PaymentCost;
  total?: string; // pre-formatted total (e.g. "0.01 BSV")
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export const SendConfirmation = (props: SendConfirmationProps) => {
  const { show, icon, lineItems, total, isProcessing = false, onConfirm, onCancel } = props;

  // The closing animation keeps the buttons mounted briefly after a click.
  const settled = useRef(false);
  useEffect(() => {
    if (show) settled.current = false;
  }, [show]);
  const settle = (action: () => void) => {
    if (settled.current || isProcessing) return;
    settled.current = true;
    action();
  };

  const { chromeStorageService } = useServiceContext();
  const { account } = chromeStorageService.getCurrentAccountObject();
  const cancel = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog
      open={show}
      onOpenChange={(open) => {
        if (!open) settle(onCancel);
      }}
    >
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          event.preventDefault();
          cancel.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault();
            opener.current.focus({ preventScroll: true });
          }
        }}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (isProcessing) event.preventDefault();
        }}
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm gap-3 overflow-y-auto rounded-[1.6rem] bg-surface p-4"
      >
        <div className="flex items-center gap-3">
          {icon ? (
            <img src={icon} alt="" className="size-10 rounded-full object-cover" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full bg-surface-raised text-brand-ink">
              <ArrowUpRight />
            </span>
          )}
          <div className="min-w-0">
            <DialogTitle className="text-xl">Review payment</DialogTitle>
            <DialogDescription className="break-words text-xs">
              <strong className="capitalize text-brand-ink">{account?.network}</strong> · {account?.name}
            </DialogDescription>
          </div>
        </div>
        <div className="min-w-0 rounded-2xl bg-surface-raised p-3">
          <p className="text-xs text-muted-foreground">{props.notice ? 'Available before fees' : 'Amount to send'}</p>
          <p className="text-display break-words text-2xl tabular-nums">{total ?? lineItems[0]?.amount}</p>
          <ol className="mt-2 grid min-w-0 gap-2">
            {lineItems.map((item, i) => (
              <li className="min-w-0 border-t border-border pt-2" key={i}>
                <p className="flex flex-wrap justify-between gap-1 text-xs">
                  <span className="text-muted-foreground">{lineItems.length > 1 ? 'Recipient ' + (i + 1) : 'To'}</span>
                  {lineItems.length > 1 && <strong>{item.amount}</strong>}
                </p>
                <bdi
                  dir="ltr"
                  className="mt-1 block select-text break-all text-balance font-mono text-[11px] leading-5 min-[360px]:text-xs"
                >
                  {item.address}
                </bdi>
              </li>
            ))}
          </ol>
        </div>
        {props.cost && (
          <dl className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl bg-surface-raised p-3 text-sm tabular-nums">
            <dt>Network fee</dt>
            <dd>{props.cost.fee.toLocaleString()} sats</dd>
            {!!props.cost.service && (
              <>
                <dt>Service fee</dt>
                <dd>{props.cost.service.toLocaleString()} sats</dd>
              </>
            )}
            <dt className="font-bold">Total debit</dt>
            <dd className="font-bold">{props.cost.total.toLocaleString()} sats</dd>
          </dl>
        )}
        {props.notice && (
          <p role="note" className="rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">
            {props.notice}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            ref={cancel}
            disabled={isProcessing}
            className="min-h-12 rounded-2xl bg-surface-raised font-semibold"
            onClick={() => settle(onCancel)}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isProcessing || !account || !lineItems.length}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-bold disabled:opacity-50"
            onClick={() => settle(onConfirm)}
          >
            {isProcessing && <Loader2 className="animate-spin" size={16} />}
            {isProcessing ? 'Sending…' : props.prepare ? 'Check fee' : 'Send'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
