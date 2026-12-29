import { bundledArt, downloadDemoFile } from './demo-download';

// The opaque Demo sandbox cannot call print() on a child frame. Export the
// same A4 document with its local artwork embedded so it prints offline.
async function embedArt(image: HTMLImageElement) {
  const blob = await bundledArt(image.getAttribute('src') ?? '');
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
  downloadDemoFile(file, title, 'html');
}
