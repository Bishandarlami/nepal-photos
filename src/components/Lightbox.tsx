'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { titleToSlug } from '@/lib/api/slug';

export interface LightboxPhoto {
  src: string;
  alt?: string;
  location: string;
  year?: string;
  caption?: string;
}

interface LightboxProps {
  photos: LightboxPhoto[];
  currentIndex: number | null;
  onClose: () => void;
  onChange: (newIndex: number) => void;
}

export default function Lightbox({
  photos,
  currentIndex,
  onClose,
  onChange
}: LightboxProps) {
  const touchStart = useRef<number | null>(null);
  const open = currentIndex !== null;

  const step = (by: number) => {
    if (currentIndex === null) return;
    onChange((currentIndex + by + photos.length) % photos.length);
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // stop the page behind from scrolling
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => void (document.body.style.overflow = '');
  }, [open]);

  if (currentIndex === null) return null;
  const photo = photos[currentIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.location}
      onClick={onClose}
      onTouchStart={e => (touchStart.current = e.touches[0].clientX)}
      onTouchEnd={e => {
        if (touchStart.current === null) return;
        const moved = e.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page p-4 md:p-10"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-6xl items-center justify-between gap-3 pb-4 font-mono text-xs md:text-[13px] uppercase tracking-widest text-muted"
      >
        <span className="min-w-0">
          {String(currentIndex + 1).padStart(2, '0')} /{' '}
          {String(photos.length).padStart(2, '0')} — {photo.location}
          {photo.year && ` · ${photo.year}`}
        </span>
        <span className="flex shrink-0 gap-4">
          <Link
            href={`/explore?place=${titleToSlug(photo.location)}`}
            className="hover:text-accent"
          >
            View on map ↗
          </Link>
          <button onClick={onClose} className="uppercase hover:text-accent">
            Close<span className="max-sm:hidden"> [Esc]</span>
          </button>
        </span>
      </div>

      <div className="flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center">
        <img
          src={photo.src}
          alt={photo.alt || photo.location}
          onClick={e => e.stopPropagation()}
          className="max-h-full max-w-full object-contain shadow-2xl"
        />
      </div>

      {/* filmstrip: the frames either side of this one */}
      <div onClick={e => e.stopPropagation()} className="flex gap-1.5 pt-3">
        {photos.map((item, i) =>
          Math.abs(i - currentIndex) > 4 ? null : (
            <button
              key={item.src}
              onClick={() => onChange(i)}
              aria-label={`Frame ${i + 1}`}
              aria-current={i === currentIndex}
              className={`size-10 border sm:size-12 ${i === currentIndex ? 'border-accent' : 'border-transparent opacity-50 hover:opacity-100'} ${Math.abs(i - currentIndex) > 2 ? 'max-sm:hidden' : ''}`}
            >
              <img src={item.src} alt="" className="h-full w-full object-cover" />
            </button>
          )
        )}
      </div>

      {photo.caption && (
        <p
          onClick={e => e.stopPropagation()}
          className="w-full max-w-6xl pt-3 text-center font-mono text-xs uppercase tracking-widest text-muted md:text-[13px]"
        >
          {photo.caption}
        </p>
      )}

      <div
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-6xl items-center justify-between font-mono text-xs uppercase tracking-widest md:text-[13px]"
      >
        <button
          onClick={() => step(-1)}
          className="min-h-[44px] shrink-0 whitespace-nowrap uppercase text-muted hover:text-accent"
        >
          ← Prev
        </button>
        <button
          onClick={() => step(1)}
          className="min-h-[44px] shrink-0 whitespace-nowrap uppercase text-muted hover:text-accent"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
