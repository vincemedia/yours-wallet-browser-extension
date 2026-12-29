import { useLayoutEffect, useRef, useState } from 'react';

// Scale the A4 preview to the actual sheet width, including narrow popups.
export function SamplePreview({ title, html }: { title: string; html: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current!;
    const measure = () => setScale(node.clientWidth / 794);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <span ref={ref} className="relative block aspect-[210/150] w-full overflow-hidden rounded-xl bg-white">
      <iframe
        title={title}
        aria-hidden
        tabIndex={-1}
        sandbox=""
        srcDoc={html}
        scrolling="no"
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
        style={{ width: 794, height: 567, transform: 'scale(' + scale + ')' }}
      />
    </span>
  );
}
