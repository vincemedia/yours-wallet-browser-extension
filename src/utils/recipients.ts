import { getAddressInfo } from 'bitcoin-address-validation';
import type { WalletChain } from './constants';

export function validDestination(address: string, chain: WalletChain) {
  try {
    const info = getAddressInfo(address);
    return info.type === 'p2pkh' && info.network === (chain === 'test' ? 'testnet' : 'mainnet');
  } catch {
    return false;
  }
}

type Amount = {
  amountType: 'bsv' | 'usd';
  satSendAmount: number | null;
  usdSendAmount: number | null;
  max?: boolean;
};

// Use the same amounts for the button, confirmation and payment request.
export function paymentAmounts(recipients: Amount[], rate: number, balance: number) {
  const missingRate = recipients.some((r) => r.amountType === 'usd') && !(Number.isFinite(rate) && rate > 0);
  const amounts = recipients.map((r) =>
    r.amountType === 'bsv'
      ? (r.satSendAmount ?? 0)
      : missingRate
        ? 0
        : Math.ceil(((r.usdSendAmount ?? 0) / rate) * 1e8),
  );
  const total = amounts.reduce((sum, n) => sum + n, 0);
  const valid =
    !missingRate &&
    amounts.length > 0 &&
    amounts.every((n) => Number.isSafeInteger(n) && n > 0) &&
    Number.isSafeInteger(total) &&
    total <= balance;
  const sendAll =
    valid &&
    recipients.length === 1 &&
    recipients[0].max === true &&
    recipients[0].amountType === 'bsv' &&
    total === balance;
  return { amounts, total, valid, sendAll, missingRate };
}
