'use client';

import Link from 'next/link';
import { useState } from 'react';

export type AtlasPlace = {
  title: string;
  slug: string;
  count: number;
  cover: string | null;
  /** position on the drawing */
  x: number;
  y: number;
};

const label = 'font-mono text-xs uppercase tracking-widest md:text-[13px]';

/** District list and flat map that light each other up */
export function AtlasIndex({
  places,
  outline,
  box,
  meridians,
  parallels
}: {
  places: Array<AtlasPlace>;
  /** province borders as SVG paths */
  outline: Array<string>;
  /** left, top, width, height of the drawing */
  box: [number, number, number, number];
  meridians: Array<{ at: number; text: string }>;
  parallels: Array<{ at: number; text: string }>;
}) {
  const [on, setOn] = useState<string>();
  const hovered = places.find(place => place.title === on);
  const light = (title: string) => ({
    onMouseEnter: () => setOn(title),
    onMouseLeave: () => setOn(undefined),
    onFocus: () => setOn(title),
    onBlur: () => setOn(undefined)
  });
  const [left, top, width, height] = box;

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className={`${label} text-muted`}>02 / Geographical index</p>
        <h2 className="mt-3 font-serif text-3xl leading-[1.05] tracking-tight sm:text-4xl md:text-5xl">
          Browse by district.
        </h2>
        <p className="mt-3 max-w-md text-base leading-relaxed md:text-lg">
          Select any district below to view its frames, or explore the terrain
          in 3D.
        </p>
        <Link
          href="/explore?view=atlas"
          className={`mt-5 inline-block border border-ink px-4 py-2.5 hover:border-accent hover:text-accent font-mono text-xs uppercase tracking-wider md:text-sm`}
        >
          Launch interactive 3D map ↗
        </Link>

        <ol className="mt-6 border-t border-line">
          {places.map((place, i) => (
            <li key={place.title} className="border-b border-line">
              <Link
                href={`/${place.slug}`}
                {...light(place.title)}
                className={`-mx-2 flex min-h-[48px] items-center gap-4 px-2 py-2 transition-colors md:min-h-0 md:items-baseline ${on === place.title ? 'bg-surface text-accent' : ''}`}
              >
                <span className="font-mono text-xs text-muted md:text-sm">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="grow font-serif text-lg md:text-xl">{place.title}</span>
                <span className="font-mono text-xs text-muted md:text-sm">
                  [{place.count}]
                </span>
                <span
                  aria-hidden
                  className={`w-3 font-mono text-xs ${on === place.title ? '' : 'md:opacity-0'}`}
                >
                  ↗
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="lg:col-span-7">
        <div className="relative border border-line">
          <div className="pointer-events-none font-mono text-xs text-muted">
            {meridians.map(line => (
              <span
                key={line.text}
                className="absolute bottom-1 -translate-x-1/2"
                style={{ left: `${((line.at - left) / width) * 100}%` }}
              >
                {line.text}
              </span>
            ))}
            {parallels.map(line => (
              <span
                key={line.text}
                className="absolute left-1.5 -translate-y-1/2 max-md:hidden"
                style={{ top: `${((line.at - top) / height) * 100}%` }}
              >
                {line.text}
              </span>
            ))}
          </div>
          {hovered?.cover && (
            <div className="pointer-events-none absolute right-2 top-2 w-24 border border-line bg-surface p-1.5 sm:w-44">
              <img src={hovered.cover} alt="" className="h-auto w-full" />
              <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted">
                {hovered.title} [{hovered.count}]
              </p>
            </div>
          )}
          <svg viewBox={box.join(' ')} className="h-auto w-full">
            {meridians.map(line => (
              <line
                key={line.text}
                x1={line.at}
                x2={line.at}
                y1={top}
                y2={top + height - 0.25}
                className="stroke-line"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {parallels.map(line => (
              <line
                key={line.text}
                x1={left + 0.4}
                x2={left + width}
                y1={line.at}
                y2={line.at}
                className="stroke-line"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {outline.map((d, i) => (
              <path
                key={i}
                d={d}
                className="fill-surface stroke-muted"
                strokeWidth={0.7}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {places.map(place => (
              <Link
                key={place.title}
                href={`/${place.slug}`}
                aria-label={`${place.title}, ${place.count} photos`}
                {...light(place.title)}
              >
                <circle
                  cx={place.x}
                  cy={place.y}
                  r={0.07}
                  fill="transparent"
                  className="max-md:[r:0.14px]"
                />
                <circle
                  cx={place.x}
                  cy={place.y}
                  r={on === place.title ? 0.075 : 0.042}
                  className="fill-accent stroke-page transition-all max-md:[r:0.09px]"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              </Link>
            ))}
          </svg>
          {hovered && (
            <span
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap border border-white/15 bg-[#242321] px-2 py-1 text-[#F2EFE7] ${label}`}
              style={{
                left: `${((hovered.x - left) / width) * 100}%`,
                top: `${((hovered.y - top - 0.11) / height) * 100}%`
              }}
            >
              {hovered.title}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
