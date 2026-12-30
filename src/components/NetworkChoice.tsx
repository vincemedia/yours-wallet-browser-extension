import { NetWork } from '../services/types/provider.types';
import { Theme } from '../theme.types';

export const NetworkChoice = ({
  network,
  onChange,
  theme,
}: {
  network: NetWork;
  onChange: (network: NetWork) => void;
  theme: Theme;
}) => {
  const contrast = theme.color.global.contrast;
  const gray = theme.color.global.gray;
  const accent = '#5fe493';

  const option = (value: NetWork, label: string) => {
    const selected = network === value;
    return (
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onChange(value)}
        className="min-h-11 flex-1 rounded-full py-2 text-sm font-semibold"
        style={{
          color: selected ? '#010101' : contrast,
          background: selected ? 'linear-gradient(135deg,#a1ff8b,#5fe493,#34d399)' : theme.color.global.row,
          border: `1px solid ${selected ? accent : gray + '40'}`,
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="w-[87%] mb-4">
      <p className="text-[10px] mb-1.5 text-center" style={{ color: gray }}>
        Choose the network for this deck. It cannot be changed later.
      </p>
      <div className="flex gap-2">
        {option(NetWork.Mainnet, 'Mainnet')}
        {option(NetWork.Testnet, 'Testnet')}
      </div>
      <p aria-live="polite" className="mt-2 text-center text-xs" style={{ color: gray }}>
        {network === NetWork.Mainnet
          ? 'Mainnet uses real BSV. Back up your recovery phrase offline before receiving funds.'
          : 'Testnet uses practice coins with no cash value. Use a separate recovery phrase.'}
      </p>
    </div>
  );
};
