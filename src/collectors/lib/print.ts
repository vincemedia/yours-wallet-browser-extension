/**
 * Handing a document to the printer.
 *
 * A hidden iframe rather than `window.open`: a popup is blocked by default on
 * the one gesture that matters, and a new tab full of somebody's recovery
 * phrase is a tab they can leave open. The frame is in the page for as long as
 * the dialogue is and then it is gone.
 *
 * `srcdoc` rather than a blob URL, so the document never exists at an address
 * anything could navigate to or a service worker could cache. Twelve words are
 * the one payload in this app that should not touch a URL.
 */
export async function printDocument(html: string, title = 'Print'): Promise<void> {
  if (typeof window === 'undefined') return;

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.title = title;
  // Off-screen rather than display:none — a frame with no box does not always
  // lay out, and a print of an unlaid-out document is a blank page.
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:210mm;height:297mm;opacity:0;pointer-events:none;border:0;';
  frame.srcdoc = html;

  const done = new Promise<void>((resolve) => {
    frame.onload = () => resolve();
  });
  document.body.appendChild(frame);
  await done;

  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    return;
  }

  // Fonts first. Printing before the webfont resolves prints the fallback,
  // which on a card whose whole point is that it looks like the app is the
  // one thing that would give it away.
  try {
    await (frame.contentDocument?.fonts?.ready ?? Promise.resolve());
  } catch {
    // A document without the Font Loading API prints with whatever it has.
  }

  win.focus();
  win.print();

  // Long enough for the dialogue to take its own snapshot of the document.
  // Removing the frame while the sheet is open cancels the job in Safari.
  window.setTimeout(() => frame.remove(), 1000);
}
