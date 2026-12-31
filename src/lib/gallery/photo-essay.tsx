'use client';

import { useState } from 'react';
import Lightbox from '@/components/Lightbox';
import { Photo } from '@/types';
import { PhotoTile, toSlides } from './photo-tile';

const wide = (photo: Photo) => photo.width > photo.height;

/**
 * An opening frame, then two pairs and one full-width break, repeating.
 * Nothing is cropped: a pair shares the width so both end up the same height.
 */
function layout(photos: Array<Photo>) {
  const lead = photos.find(wide) ?? photos[0];
  const rest = photos.filter(photo => photo !== lead);
  const rows: Array<Array<Photo>> = lead ? [[lead]] : [];
  for (let turn = 0; rest.length; turn++) {
    const solo = turn % 3 === 2 && wide(rest[0]);
    rows.push(rest.splice(0, solo ? 1 : 2));
  }
  return rows;
}

export function PhotoEssay({ photos }: { photos: Array<Photo> }) {
  const [open, setOpen] = useState<number | null>(null);
  const rows = layout(photos);
  const ordered = rows.flat();

  return (
    <>
      <div className="space-y-10">
        {rows.map(row => (
          <div
            key={row[0].url}
            className={`flex flex-col gap-6 sm:flex-row sm:items-start ${
              row.length === 1 && !wide(row[0]) ? 'mx-auto max-w-xl' : ''
            }`}
          >
            {row.map(photo => (
              <div
                key={photo.url}
                className="min-w-0 sm:[flex:var(--shape)_1_0%]"
                style={
                  { '--shape': photo.width / photo.height } as React.CSSProperties
                }
              >
                <PhotoTile
                  photo={photo}
                  number={ordered.indexOf(photo) + 1}
                  onOpen={() => setOpen(ordered.indexOf(photo))}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <Lightbox
        currentIndex={open}
        photos={toSlides(ordered)}
        onClose={() => setOpen(null)}
        onChange={setOpen}
      />
    </>
  );
}
