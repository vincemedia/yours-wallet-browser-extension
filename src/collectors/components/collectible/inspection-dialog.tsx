'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './inspection-dialog.module.css';

/** Keep keyboard focus and scrolling inside the inspection surface. */
export function InspectionDialog({
  title,
  onClose,
  onStep,
  immersive = true,
  children,
}: {
  title: string;
  onClose: () => void;
  onStep: (delta: number) => void;
  immersive?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      node.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  // Activity never has to re-render the scene. Leave the layout slots in
  // place so hiding the controls cannot change the size of a held card.
  useEffect(() => {
    const node = dialog.current!;
    if (!immersive) return;
    let timer: number;
    const wake = () => {
      node.removeAttribute('data-idle');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => node.setAttribute('data-idle', ''), 3200);
    };
    const events = ['pointerdown', 'pointermove', 'keydown', 'focusin', 'wheel'];
    events.forEach((event) => node.addEventListener(event, wake, { passive: true }));
    wake();
    return () => {
      window.clearTimeout(timer);
      node.removeAttribute('data-idle');
      events.forEach((event) => node.removeEventListener(event, wake));
    };
  }, [immersive]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onKeyDown={(e) => {
        if (
          e.defaultPrevented ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.repeat ||
          (e.target as HTMLElement).closest('input, textarea, [role="menu"], [contenteditable]')
        )
          return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          onStep(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`${styles.studio} fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-x-hidden overscroll-contain text-white backdrop:bg-black`}
    >
      {children}
    </dialog>
  );
}
