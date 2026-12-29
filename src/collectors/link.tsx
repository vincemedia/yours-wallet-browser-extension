import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; onNavigate?: () => void; scroll?: boolean };
export default forwardRef<HTMLAnchorElement, Props>(function DemoLink(
  { href, onClick, onNavigate, scroll, ...props },
  ref,
) {
  return (
    <Link
      ref={ref}
      to={href}
      state={{ scroll, fromDemo: true }}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onNavigate?.();
      }}
    />
  );
});
