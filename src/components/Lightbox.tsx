'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { titleToSlug } from '@/lib/api/slug';

export interface LightboxPhoto {
  src: string;
  alt?: string;
  location: string;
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page/95 p-4 backdrop-blur-md md:p-10"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-6xl items-center justify-between gap-3 pb-4 font-mono text-[11px] uppercase tracking-widest text-ink/70"
      >
        <span className="truncate">
          {String(currentIndex + 1).padStart(2, '0')} /{' '}
          {String(photos.length).padStart(2, '0')} — {photo.location}
        </span>
        <span className="flex shrink-0 gap-4">
          <Link
            href={`/?place=${titleToSlug(photo.location)}`}
            className="hover:text-amber-500"
          >
            View on map ↗
          </Link>
          <button onClick={onClose} className="uppercase hover:text-amber-500">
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

      <div
        onClick={e => e.stopPropagation()}
        className="flex w-full max-w-6xl items-center justify-between pt-4 font-mono text-[11px] uppercase tracking-widest"
      >
        <button
          onClick={() => step(-1)}
          className="uppercase text-ink/65 hover:text-amber-500"
        >
          ← Prev
        </button>
        <span className="truncate px-4 text-center text-ink/55">
          {photo.caption || photo.location}
        </span>
        <button
          onClick={() => step(1)}
          className="uppercase text-ink/65 hover:text-amber-500"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
