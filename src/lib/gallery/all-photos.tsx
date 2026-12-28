'use client';

import { useMemo, useState } from 'react';
import { Photo } from '@/types';
import { PhotoGrid } from './photo-grid';

/** Every photo, with a strip of place filters above */
export function AllPhotos({
  photos,
  places
}: {
  photos: Array<Photo>;
  places: Array<string>;
}) {
  const [place, setPlace] = useState<string>();
  const shown = useMemo(
    () => (place ? photos.filter(photo => photo.place === place) : photos),
    [photos, place]
  );

  return (
    <div className="pt-8 md:px-4">
      <div className="no-scrollbar mx-auto mb-8 flex max-w-7xl overflow-x-auto whitespace-nowrap border-b border-ink/10">
        {[undefined, ...places].map(name => (
          <button
            key={name ?? 'all'}
            onClick={() => setPlace(name)}
            aria-pressed={place === name}
            className={`shrink-0 border-b-2 px-3 py-2.5 font-mono text-[11px] uppercase tracking-wider
              ${place === name ? 'border-amber-500 text-amber-500' : 'border-transparent text-ink/60 hover:text-ink'}`}
          >
            {name ?? `All [${photos.length}]`}
          </button>
        ))}
      </div>

      {shown.length > 0 ? (
        <PhotoGrid photos={shown} />
      ) : (
        <p className="text-center text-ink/40">No photos here yet.</p>
      )}
    </div>
  );
}
