// Do not silently turn a signed, malformed or over-precise paste into a
// different payment. Keep the text visible and disable confirmation.
export function amountError(text: string, decimals: number) {
  if (!text) return '';
  if (text.length > 18) return 'Amount too long';
  if (!/^\d*([.,]\d*)?$/.test(text)) return 'Enter a positive number';
  if ((text.split(/[.,]/)[1]?.length ?? 0) > decimals)
    return decimals ? 'Use at most ' + decimals + ' decimal places' : 'Enter a whole number';
  if (!Number.isSafeInteger(Math.round(Number(text.replace(',', '.')) * 10 ** decimals))) return 'Amount too large';
  return '';
}

export function roundAmount(amount: number, decimals: number) {
  return Number(amount.toFixed(decimals));
}
export function displayAmount(amount: number, decimals: number) {
  return amount
    .toFixed(decimals)
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '');
}
