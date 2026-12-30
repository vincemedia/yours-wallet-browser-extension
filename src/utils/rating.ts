// One automatic invitation per installation. Never record the answer or any wallet details.
const shownKey = 'yours.rating.shown';
const pendingKey = 'yours.rating.pending';

// Imports reload the wallet, and a USB restore finishes in a separate extension window.
export function ratingAfterImport() {
  try {
    if (!localStorage.getItem(shownKey)) localStorage.setItem(pendingKey, String(Date.now() + 10 * 60_000));
  } catch {
    // An optional invitation must never interrupt a restore.
  }
}

export function takeImportInvitation() {
  try {
    const expires = Number(localStorage.getItem(pendingKey));
    localStorage.removeItem(pendingKey);
    return expires > Date.now();
  } catch {
    return false;
  }
}

export function claimInvitation(manual: boolean) {
  try {
    if (!manual && localStorage.getItem(shownKey)) return false;
    localStorage.setItem(shownKey, '1');
    return true;
  } catch {
    return manual;
  }
}
