import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { TopNav } from '../components/TopNav';
import { InspectArt } from '../components/InspectArt';
import { marketUrl, parseMarket, type MarketCard } from '../utils/collectibles';
import { YoursLoader } from '@/components/brand/animated-mark';

export function Catalog() {
  const [sales, setSales] = useState(false);
  const [retry, refresh] = useState(0);
  const [search, setSearch] = useState('');
  const [query, commit] = useState('');
  const [offset, page] = useState(0);
  const [hasNext, next] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      page(0);
      commit(search.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);
  const [items, setItems] = useState<MarketCard[]>();
  const [error, setError] = useState(false);
  const [inspecting, inspect] = useState('');
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    setItems(undefined);
    setError(false);
    inspect('');
    fetch(
      marketUrl +
        (sales ? '/sales' : '') +
        '?limit=60&offset=' +
        offset +
        (query ? '&text=' + encodeURIComponent(query) : ''),
      { signal: controller.signal, credentials: 'omit' },
    )
      .then(async (r) => {
        if (!r.ok) throw Error();
        const rows = await r.json();
        if (active) next(Array.isArray(rows) && rows.length === 60);
        return parseMarket(rows, sales);
      })
      .then((result) => {
        if (active) setItems(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [sales, retry, offset, query]);
  const filtered = search.trim() === query ? items : undefined;
  const price = (item: MarketCard) => (item.sats / 1e8).toLocaleString('en-US', { maximumFractionDigits: 8 }) + ' BSV';
  return (
    <div className="size-full overflow-y-auto px-4 pt-16 pb-24">
      <TopNav />
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">1Sat · Mainnet · Read only</p>
          <h1 className="text-display text-[28px]">Catalog</h1>
        </div>
        <button
          className="grid size-11 place-items-center rounded-full bg-surface"
          aria-label="Refresh market"
          onClick={() => refresh((n) => n + 1)}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      <div className="mb-3 flex gap-2">
        {['Listings', 'Sales'].map((name, i) => (
          <button
            key={name}
            aria-pressed={sales === !!i}
            onClick={() => {
              page(0);
              setSales(!!i);
            }}
            className={'rounded-full px-4 py-2 text-sm font-semibold ' + (sales === !!i ? 'bg-brand' : 'bg-surface')}
          >
            {name}
          </button>
        ))}
      </div>
      <label className="mb-4 flex items-center gap-2 rounded-full bg-surface px-4 py-3 text-sm text-muted-foreground">
        <Search size={16} />
        <input
          aria-label="Search catalog"
          placeholder="Search 1Sat listings and sales"
          maxLength={100}
          className="min-w-0 flex-1 text-foreground"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {(offset > 0 || hasNext) && (
        <div className="mb-3 flex items-center justify-between text-sm">
          <button
            className="min-h-11 rounded-full bg-surface px-4 disabled:opacity-50"
            disabled={!offset}
            onClick={() => page(offset - 60)}
          >
            Previous
          </button>
          <span aria-live="polite">Page {1 + offset / 60}</span>
          <button
            className="min-h-11 rounded-full bg-surface px-4 disabled:opacity-50"
            disabled={!filtered || !hasNext}
            onClick={() => page(offset + 60)}
          >
            Next
          </button>
        </div>
      )}
      {error ? (
        <p role="alert" className="p-6 text-center text-sm text-muted-foreground">
          1Sat market data is unavailable.{' '}
          <button className="text-brand-ink" onClick={() => refresh((n) => n + 1)}>
            Try again
          </button>
        </p>
      ) : !filtered ? (
        <YoursLoader className="min-h-44" />
      ) : !filtered.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No matching {sales ? 'sales' : 'listings'}.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => inspect(item.id)}
              className="min-w-0 overflow-hidden rounded-[1.4rem] bg-surface text-left"
            >
              <img
                src={item.image}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="aspect-square w-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/brand/icon-512.png';
                }}
              />
              <span className="block truncate px-3 pt-2 text-sm font-bold">{item.name}</span>
              <span className="block px-3 pb-3 text-xs font-semibold text-bsv">{price(item)}</span>
            </button>
          ))}
        </div>
      )}
      {inspecting && filtered && (
        <InspectArt
          initial={inspecting}
          cards={filtered}
          close={() => inspect('')}
          action={(item) => (
            <p className="text-center font-semibold text-bsv">
              {sales ? 'Sold for' : 'Listed at'} {price(item)}
            </p>
          )}
        />
      )}
    </div>
  );
}
