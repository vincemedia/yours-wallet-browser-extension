import Image from '@/image';
import { BsvMark } from '@/components/brand/bsv-mark';
import type { Asset } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What an asset looks like, at whatever size.
 *
 * The two that are money wear their own mark, as does any token that brought
 * its own; the rest get a tinted disc with two letters in it, which is lighter
 * than a logo file each and more consistent than a mix of official marks at
 * different optical weights.
 *
 * Lifted out of the row it was written for, because a transaction wants the
 * same mark at four times the size and a second copy of the rules is a second
 * chance to disagree with itself.
 */
export function AssetMark({
  asset,
  size = 44,
  className,
}: {
  asset: Pick<Asset, 'kind' | 'ticker' | 'color'> & { icon?: string };
  size?: number;
  className?: string;
}) {
  const shape = cn('shrink-0 rounded-full', className);

  if (asset.kind === 'bsv') {
    return <BsvMark className={cn(shape, 'size-auto')} style={{ width: size, height: size }} />;
  }

  if (asset.icon) {
    return (
      <Image
        src={asset.icon}
        alt=""
        width={size}
        height={size}
        className={shape}
        style={{ width: size, height: size }}
      />
    );
  }

  if (asset.kind === 'stable') {
    return (
      <Image
        src="/images/freedom-dollar.png"
        alt=""
        width={size}
        height={size}
        className={shape}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={cn(shape, 'flex items-center justify-center font-bold')}
      style={{
        width: size,
        height: size,
        background: `${asset.color}22`,
        color: asset.color,
        fontSize: size * 0.3,
      }}
    >
      {asset.ticker.slice(0, 2)}
    </span>
  );
}
