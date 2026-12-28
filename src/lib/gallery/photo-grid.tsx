'use client';

import { useState } from 'react';
import Lightbox from '@/components/Lightbox';
import { Photo } from '@/types';

/** Columns that keep every photo's own shape, so portraits stay tall */
export function PhotoGrid({
  photos,
  columns = 'sm:columns-2 lg:columns-3'
}: {
  photos: Array<Photo>;
  columns?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  return (
    <>
    <div className={`mx-auto max-w-7xl columns-1 gap-6 ${columns}`}>
      {photos.map((photo, index) => (
        <figure key={photo.url} className="mb-6 break-inside-avoid">
          <button
            onClick={() => setActiveIdx(index)}
            className="group relative block w-full cursor-zoom-in overflow-hidden"
          >
            <img
              src={photo.url}
              width={photo.width}
              height={photo.height}
              alt={`${photo.place}, photo ${index + 1}`}
              loading="lazy"
              className="h-auto w-full bg-ink/5"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10 text-left font-mono uppercase text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="block text-xs tracking-widest">
                {photo.place}
              </span>
              {photo.exif && (
                <span className="mt-1 block text-[10px] text-white/70">
                  {photo.exif}
                </span>
              )}
            </span>
          </button>
          <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Fig. {String(index + 1).padStart(2, '0')} — {photo.place}
          </figcaption>
        </figure>
      ))}
    </div>
      <Lightbox
        currentIndex={activeIdx}
        photos={photos.map(photo => ({
          src: photo.url,
          location: photo.place,
          caption: photo.exif ?? undefined
        }))}
        onClose={() => setActiveIdx(null)}
        onChange={setActiveIdx}
      />
    </>
  );
}
