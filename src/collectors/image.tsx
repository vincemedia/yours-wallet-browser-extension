import { forwardRef, type ImgHTMLAttributes } from 'react';

type Props = ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean; unoptimized?: boolean };
export default forwardRef<HTMLImageElement, Props>(function Artwork(
  { fill, priority, unoptimized, style, loading, ...props },
  ref,
) {
  return (
    <img
      ref={ref}
      loading={priority ? 'eager' : (loading ?? 'lazy')}
      decoding="async"
      style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style}
      {...props}
    />
  );
});
