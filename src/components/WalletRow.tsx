import { useTheme } from '../hooks/useTheme';

export type WalletRowTypes = {
  element: JSX.Element;
  onClick: () => void;
};

export const WalletRow = (props: WalletRowTypes) => {
  const { element, onClick } = props;
  const { theme } = useTheme();
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex text-left items-center rounded-2xl px-4 py-3 mx-3 cursor-pointer transition-colors duration-150 bg-surface hover:bg-surface-raised"
      style={{ border: `1px solid ${theme.color.global.gray}15` }}
    >
      {element}
    </button>
  );
};
