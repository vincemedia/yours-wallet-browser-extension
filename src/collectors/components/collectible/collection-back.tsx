import { useId, type CSSProperties } from 'react';
import { YoursMark } from '@/components/brand/logo';
import { createContext, useContext } from 'react';
import { hashUnit } from '@/lib/rng';
import type { Collectible } from '@/lib/types';
import styles from './turn-card.module.css';

/** A single die and ink per collection, including when viewed in the box. */
export const CardSeries = createContext<(slug: string) => { name: string; palette: { stops: string[] } } | undefined>(
  () => undefined,
);

export function CollectionBack({ item, small = false }: { item: Pick<Collectible, 'collection'>; small?: boolean }) {
  const id = useId();
  const set = useContext(CardSeries)(item.collection);
  const ink = set?.palette.stops[0] ?? '#185d42';
  const design = Math.floor(hashUnit(item.collection) * 3);
  return (
    <span className={styles.back} style={{ '--ink': ink } as CSSProperties} data-pattern={design}>
      <span className={styles.stamp}>{set?.name ?? 'Yours'}</span>
      {!small && (
        <>
          <span className={styles.seal}>
            <YoursMark id={id} className="h-[42%]" />
          </span>
          <span className={styles.stamp}>{set?.name ?? 'Yours'}</span>
        </>
      )}
    </span>
  );
}
