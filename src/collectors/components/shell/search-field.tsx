'use client';

import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The inset well every list screen starts with. */
export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  className,
  autoFocus = false,
  onFocus,
  onCancel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  /** For a field that opens something, rather than filtering in place. */
  onFocus?: () => void;
  /** Escape, and the clear button when the field is already empty. */
  onCancel?: () => void;
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        inputMode="search"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return;
          e.currentTarget.blur();
          onCancel?.();
        }}
        className="h-12 w-full rounded-2xl bg-surface pr-11 pl-11 text-[0.95rem] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
