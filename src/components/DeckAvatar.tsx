import { useState } from 'react';
import { Avatar } from '@/components/marble';
import { HOSTED_YOURS_IMAGE } from '../utils/constants';

export function DeckAvatar({
  account,
  size,
  className = '',
}: {
  account: { icon?: string; name: string };
  size: number;
  className?: string;
}) {
  const [loaded, setLoaded] = useState('');
  const src = account.icon;
  return (
    <span
      aria-hidden
      className={'relative inline-flex shrink-0 overflow-hidden rounded-full ' + className}
      style={{ width: size, height: size }}
    >
      <Avatar seed={account.name} size={size} className="[&>svg]:size-full!" />
      {src && src !== HOSTED_YOURS_IMAGE && (
        <img
          className={'absolute inset-0 size-full object-cover ' + (loaded === src ? '' : 'opacity-0')}
          alt=""
          referrerPolicy="no-referrer"
          src={src}
          onLoad={() => setLoaded(src)}
          onError={() => setLoaded('')}
        />
      )}
    </span>
  );
}
