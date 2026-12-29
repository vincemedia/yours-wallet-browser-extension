// The opaque Demo sandbox cannot call print() on a child frame. Export the
// same A4 document with its local artwork embedded so it prints offline.
async function embedArt(image: HTMLImageElement) {
  const url = new URL(image.getAttribute('src') ?? '', location.href);
  if (url.protocol !== location.protocol || url.host !== location.host) throw Error('Expected bundled artwork');
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing artwork');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw Error('Invalid artwork');
  image.src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function savePrintSheet(html: string, title: string) {
  const sheet = new DOMParser().parseFromString(html, 'text/html');
  const policy = sheet.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  sheet.head.prepend(policy);
  await Promise.all(Array.from(sheet.images, embedArt));
  const file = new Blob(['<!doctype html>', sheet.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'Yours Demo - ' + title.replace(/[^\p{L}\p{N} _-]/gu, '_').slice(0, 80) + '.html';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
