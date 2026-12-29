import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { copyDemo } from '@/lib/demo-links';

// A sandbox without allow-popups cannot open a new browser tab. Hand the
// visitor the destination without involving the wallet or leaving Demo.
export const DemoExternal = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { href: string }>(
  function DemoExternal({ href, children, ...props }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        title="Copy website link"
        {...props}
        onClick={() => void copyDemo(href, 'Website link copied')}
      >
        <span className="sr-only">Copy link to </span>
        {children}
      </button>
    );
  },
);
