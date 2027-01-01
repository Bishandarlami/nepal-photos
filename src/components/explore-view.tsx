'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { titleToSlug } from '@/lib/api/slug';
import { PageShell } from '@/lib/gallery/page-shell';
import { Album } from '@/types';

const NepalMap = dynamic(() => import('@/lib/map/nepal-map'), {
  ssr: false
});

const mono = 'font-mono text-xs uppercase tracking-widest md:text-[13px]';

/** The calm introduction shown before the full-screen atlas */
export function Overview({ albums }: { albums: Array<Album> }) {
  const router = useRouter();
  const open = (query: string) =>
    router.push(`/explore?${query}`, { scroll: false });
  const frames = albums.reduce((sum, album) => sum + album.photoCount, 0);

  return (
    <PageShell bare>
      <div className="mx-auto max-w-[1380px] px-6 pb-14 pt-8 md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-12">
          <h1 className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Explore Nepal geographically.
          </h1>
          <p className="max-w-md text-base leading-relaxed md:text-lg">
            Every frame is mapped to the place where it was made, across{' '}
            {albums.length} districts. Whether you are visiting or already live
            here, pick a place and see what it looks like firsthand.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-y border-line py-4 md:flex-row md:items-center md:justify-between">
          <ul className={`flex flex-wrap gap-x-8 gap-y-2 text-muted ${mono}`}>
            <li>{albums.length} Districts</li>
            <li>{frames} Frames</li>
            <li>27°–30° N</li>
          </ul>
          <button
            onClick={() => open('view=atlas')}
            className={`min-h-[44px] bg-ink px-5 py-3 text-page transition-colors hover:bg-accent hover:text-white ${mono}`}
          >
            Open full-screen 3D atlas →
          </button>
        </div>

        <div className="mt-6 h-[52vh] min-h-[380px] border border-line">
          <NepalMap
            albums={albums}
            preview
            onOpen={title => open(`place=${titleToSlug(title)}`)}
          />
        </div>
        <p className={`mt-3 text-muted ${mono}`}>
          Select a pin to open it in the atlas
        </p>

        <h2 className={`mt-10 text-muted ${mono}`}>Browse a district</h2>
        <ul className="mt-3 grid border-t border-line sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
          {albums.map((album, i) => (
            <li key={album.title} className="border-b border-line">
              <Link
                href={`/${titleToSlug(album.title)}`}
                className="flex min-h-[48px] items-center gap-4 hover:text-accent"
              >
                <span className="font-mono text-xs text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="grow font-serif text-xl">{album.title}</span>
                <span className="font-mono text-xs text-muted">
                  [{album.photoCount}]
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}

/** /explore shows the overview; ?view=atlas or ?place= shows the atlas */
export function ExploreView({ albums }: { albums: Array<Album> }) {
  const router = useRouter();
  const params = useSearchParams();
  const place = params.get('place');

  if (params.get('view') !== 'atlas' && !place) {
    return <Overview albums={albums} />;
  }

  return (
    <main role="main">
      <NepalMap
        albums={albums}
        initialPlace={place}
        onBack={() => router.push('/explore', { scroll: false })}
      />
    </main>
  );
}
