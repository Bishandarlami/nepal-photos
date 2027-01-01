'use client';

import { useMemo, useState } from 'react';
import { Photo } from '@/types';
import { PhotoGrid } from './photo-grid';

type Sort = 'place' | 'newest' | 'oldest';

const SORTS: Array<[Sort, string]> = [
  ['place', 'By place'],
  ['newest', 'Newest'],
  ['oldest', 'Oldest']
];

/** Every photo, with place filters, search and sorting */
export function AllPhotos({
  photos,
  places
}: {
  photos: Array<Photo>;
  places: Array<string>;
}) {
  const [place, setPlace] = useState<string>();
  const [sort, setSort] = useState<Sort>('place');
  const [open, setOpen] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const dated = photos.some(photo => photo.date);

  const shown = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = photos.filter(
      p =>
        (!place || p.place === place) &&
        terms.every(term => p.words.includes(term))
    );
    if (sort !== 'place') {
      const way = sort === 'newest' ? -1 : 1;
      // photos without a date in the file go last
      list.sort((a, b) =>
        a.date && b.date
          ? way * a.date.localeCompare(b.date)
          : Number(!a.date) - Number(!b.date)
      );
    }
    return list;
  }, [photos, place, sort, query]);

  return (
    <div>
      {/* one scrolling row with a faded edge; on wide screens the pills wrap */}
      <div className="no-scrollbar mx-auto mb-4 flex max-w-7xl overflow-x-auto whitespace-nowrap border-b border-line pr-10 [-webkit-mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)] [mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)] lg:flex-wrap lg:overflow-visible lg:pr-0 lg:[-webkit-mask-image:none] lg:[mask-image:none]">
        {[undefined, ...places].map(name => {
          const count = name
            ? photos.filter(p => p.place === name).length
            : photos.length;
          return (
            <button
              key={name ?? 'all'}
              onClick={() => setPlace(name)}
              aria-pressed={place === name}
              className={`min-h-[44px] shrink-0 border-b-2 px-3 py-2 font-mono text-xs md:text-[13px] uppercase tracking-wider
                ${place === name ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}
            >
              {name ?? 'All'} [{count}]
            </button>
          );
        })}
      </div>

      <div className="mx-auto mb-8 flex max-w-7xl flex-col gap-3 md:flex-row md:items-center">
        {/* 16px text on phones stops iPhones zooming in on the box */}
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search photos"
          aria-label="Search photos by word, place or year"
          className="h-11 w-full rounded-none border border-line bg-page px-3 font-mono text-base uppercase tracking-wider placeholder:text-muted focus:border-accent focus:outline-none md:w-80 md:text-[13px]"
        />
        {dated && (
          <div
            role="group"
            aria-label="Sort photos"
            className="grid grid-cols-3 border border-line md:flex"
          >
            {SORTS.map(([value, text]) => (
              <button
                key={value}
                onClick={() => setSort(value)}
                aria-pressed={sort === value}
                className={`h-11 border-b-2 px-4 font-mono text-xs md:text-[13px] uppercase tracking-widest ${sort === value ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
              >
                {text}
              </button>
            ))}
          </div>
        )}
        <p
          role="status"
          className="font-mono text-xs uppercase tracking-widest text-muted md:text-[13px]"
        >
          {shown.length} {shown.length === 1 ? 'frame' : 'frames'}
        </p>
      </div>

      {shown.length > 0 ? (
        <PhotoGrid photos={shown} open={open} onOpen={setOpen} />
      ) : (
        <p className="text-center text-muted">No photos match that.</p>
      )}
    </div>
  );
}
