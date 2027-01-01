'use client';

import { createContext, useContext, useState } from 'react';
import Lightbox, { LightboxPhoto } from './Lightbox';

const Open = createContext<(index: number) => void>(() => {});

/** Lets the landing page's photographs open in the full-size viewer */
export function PlateViewer({
  slides,
  children
}: {
  slides: Array<LightboxPhoto>;
  children: React.ReactNode;
}) {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <Open.Provider value={setIndex}>
      {children}
      <Lightbox
        photos={slides}
        currentIndex={index}
        onClose={() => setIndex(null)}
        onChange={setIndex}
      />
    </Open.Provider>
  );
}

export function PlateButton({
  index,
  label,
  className,
  children
}: {
  index: number;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  const open = useContext(Open);

  return (
    <button
      type="button"
      onClick={() => open(index)}
      aria-label={label}
      className={`cursor-zoom-in ${className}`}
    >
      {children}
    </button>
  );
}
