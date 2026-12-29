import { toast } from 'sonner';

// Only seeded items survive a fresh demo. Links belong to this Chrome profile.
export function demoLink(path: string) {
  const local = new URL('index.html?expanded&demo', window.location.href);
  local.hash = path;
  return local.href;
}

export async function copyDemo(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
    return true;
  } catch {
    // Chrome can deny clipboard access in an opaque sandbox. Keep the text
    // selectable there without proxying clipboard writes through the wallet.
    const dialog = document.createElement('dialog');
    dialog.className =
      'pointer-events-auto fixed inset-0 m-auto w-[86%] rounded-3xl bg-surface p-5 text-foreground backdrop:bg-black/70';
    const title = document.createElement('p');
    title.textContent = 'Select and copy this demo text';
    dialog.setAttribute('aria-label', title.textContent);
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.value = text;
    field.className = 'my-4 w-full rounded-xl bg-background p-3 text-sm';
    field.rows = 4;
    field.setAttribute('aria-label', 'Demo text');
    const close = document.createElement('button');
    close.className = 'w-full rounded-full bg-brand p-3 font-semibold';
    close.textContent = 'Done';
    close.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.append(title, field, close);
    const host = document.querySelector('dialog[open]:modal, [role="dialog"][data-state="open"]');
    (host ?? document.body).append(dialog);
    dialog.showModal();
    field.select();
    return false;
  }
}
