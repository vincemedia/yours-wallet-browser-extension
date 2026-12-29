// The sandbox's opaque origin makes a download link to bundled artwork a
// cross-origin navigation. Fetch the bytes and download a local Blob instead.
export async function bundledArt(src: string) {
  const url = new URL(src, location.href);
  if (url.protocol !== location.protocol || url.host !== location.host) throw Error('Expected bundled artwork');
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing artwork');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw Error('Invalid artwork');
  return blob;
}

export function downloadDemoFile(file: Blob, title: string, extension: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'Yours Demo - ' + title.replace(/[^\p{L}\p{N} _-]/gu, '_').slice(0, 80) + '.' + extension;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
