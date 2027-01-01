import { FadeImg } from '@/components/fade-img';
import { Photo } from '@/types';

export const year = (photo: Photo) => photo.date?.slice(0, 4);

/** One clickable photo with its details on hover */
export function PhotoTile({
  photo,
  number,
  onOpen,
  quiet
}: {
  photo: Photo;
  number: number;
  onOpen: () => void;
  /** the archive shows only place and year on hover */
  quiet?: boolean;
}) {
  const details = [photo.camera, photo.exif].filter(Boolean).join(' • ');

  return (
    <figure>
      <button
        onClick={onOpen}
        className="group relative block w-full cursor-zoom-in overflow-hidden bg-surface"
      >
        <FadeImg
          src={photo.url}
          width={photo.width}
          height={photo.height}
          alt={`${photo.place}, photo ${number}`}
          loading="lazy"
          className={`h-auto w-full ${quiet ? '!duration-500 group-hover:scale-[1.015]' : 'group-hover:scale-[1.02]'}`}
        />
        <span
          className={`absolute inset-x-0 bottom-0 bg-black/70 text-left font-mono uppercase text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${quiet ? 'px-3 py-2' : 'p-3'}`}
        >
          <span
            className={`block ${quiet ? 'text-[11px] tracking-wider' : 'text-xs tracking-widest'}`}
          >
            {[photo.place, year(photo)].filter(Boolean).join(' · ')}
          </span>
          {details && !quiet && (
            <span className="mt-1 block text-xs text-white/85 md:text-[13px]">
              {details}
            </span>
          )}
        </span>
      </button>
      <figcaption className="mt-2 font-mono text-xs uppercase tracking-widest text-muted md:text-[13px]">
        Fig. {String(number).padStart(2, '0')} — {photo.place}
      </figcaption>
    </figure>
  );
}

export const toSlides = (photos: Array<Photo>) =>
  photos.map(photo => ({
    src: photo.url,
    location: photo.place,
    year: year(photo),
    caption:
      [photo.camera, photo.lens, photo.exif, photo.date]
        .filter(Boolean)
        .join(' • ') || undefined
  }));
