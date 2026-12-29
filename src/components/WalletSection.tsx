import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { TopNav } from './TopNav';

// Keep the fixed wallet controls outside the scroll area so the first and
// last actions are reachable even in a short toolbar popup.
export function WalletSection({ page, children }: { page: string; children: ReactNode }) {
  const scroller = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);
  return (
    <>
      <TopNav />
      <main
        ref={scroller}
        className="absolute inset-x-0 top-14 bottom-[4.75rem] overflow-x-hidden overflow-y-auto pt-2 pb-4"
      >
        {children}
      </main>
    </>
  );
}

export function WalletBackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="mb-4 flex w-full items-center gap-3">
      <button
        type="button"
        aria-label="Back"
        onClick={onBack}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-raised hover:bg-secondary"
      >
        <ArrowLeft size={18} />
      </button>
      <h2 className="text-display text-[1.25rem] leading-tight">{title}</h2>
    </div>
  );
}

export function WalletAction({
  icon,
  label,
  description,
  onClick,
  right,
  danger,
}: {
  icon: ReactNode;
  label: string;
  description?: ReactNode;
  onClick?: () => void;
  right?: ReactNode;
  danger?: boolean;
}) {
  const content = (
    <>
      <span
        className={
          'grid size-9 shrink-0 place-items-center rounded-full ' +
          (danger ? 'bg-rose-400/10 text-rose-300' : 'bg-accent text-brand-ink')
        }
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 wrap-anywhere">
        <span className={'text-sm leading-tight font-semibold ' + (danger ? 'text-rose-300' : 'text-foreground')}>
          {label}
        </span>
        {description && <span className="text-xs leading-snug text-muted-foreground">{description}</span>}
      </span>
      {right ?? (onClick && <ChevronRight className="shrink-0 text-muted-foreground" size={16} />)}
    </>
  );
  const layout = 'flex min-h-16 w-full items-center gap-3 px-3 py-3 text-left';
  // Rows containing a field or switch keep that control as the sole tab stop.
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={
        layout + ' transition-colors hover:bg-surface-raised focus-visible:-outline-offset-2 active:bg-secondary'
      }
    >
      {content}
    </button>
  ) : (
    <div className={layout}>{content}</div>
  );
}

export function WalletGroup({ children }: { children: ReactNode }) {
  return <div className="w-full divide-y divide-border overflow-hidden rounded-xl bg-surface">{children}</div>;
}

export function WalletGroupTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-2 px-1 text-[0.68rem] font-semibold tracking-widest text-muted-foreground uppercase">
      {children}
    </h2>
  );
}
