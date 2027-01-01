'use client';

import Lightbox from '@/components/Lightbox';
import { Photo } from '@/types';
import { PhotoTile, toSlides } from './photo-tile';

/** Columns that keep every photo's own shape, so portraits stay tall */
export function PhotoGrid({
  photos,
  open,
  onOpen
}: {
  photos: Array<Photo>;
  /** index of the photo in the full-screen viewer */
  open: number | null;
  onOpen: (index: number | null) => void;
}) {
  return (
    <>
      <div className="mx-auto max-w-7xl columns-1 gap-6 sm:columns-2 lg:columns-3">
        {photos.map((photo, index) => (
          <div key={photo.url} className="mb-6 break-inside-avoid">
            <PhotoTile
              quiet
              photo={photo}
              number={index + 1}
              onOpen={() => onOpen(index)}
            />
          </div>
        ))}
      </div>
      <Lightbox
        currentIndex={open}
        photos={toSlides(photos)}
        onClose={() => onOpen(null)}
        onChange={onOpen}
      />
    </>
  );
}
