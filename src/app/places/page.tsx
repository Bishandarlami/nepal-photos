import Link from 'next/link';
import { photoCount } from '@/data/site';
import { getAlbums } from '@/lib/api';
import { titleToSlug } from '@/lib/api/slug';
import { PageShell } from '@/lib/gallery/page-shell';
import { provinceAt } from '@/lib/map/geo';

export default async function PlacesPage() {
  const places = await getAlbums();

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl pb-8 pt-12 md:px-6">
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {places.map((place, idx) => (
            <Link
              key={place.title}
              href={`/${titleToSlug(place.title)}`}
              className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-6 transition-colors hover:text-amber-500 md:py-8"
            >
              <span className="font-mono text-xs opacity-40">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="text-center">
                <h2 className="font-serif text-2xl tracking-tight sm:text-3xl md:text-4xl">
                  {place.title}
                </h2>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-45">
                  {provinceAt(place.lng, place.lat)}
                </p>
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider opacity-50 group-hover:opacity-100">
                {photoCount(place.photoCount)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
