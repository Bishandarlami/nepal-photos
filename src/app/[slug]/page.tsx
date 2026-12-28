import Link from 'next/link';
import { photoCount } from '@/data/site';
import { getAlbum, getAlbums } from '@/lib/api';
import { titleToSlug } from '@/lib/api/slug';
import { PageShell } from '@/lib/gallery/page-shell';
import { PhotoGrid } from '@/lib/gallery/photo-grid';
import { provinceAt } from '@/lib/map/geo';

export const dynamicParams = false;

export async function generateStaticParams() {
  const albums = await getAlbums();
  return albums.map(album => ({ slug: titleToSlug(album.title) }));
}

export default async function AlbumPage({
  params: { slug }
}: {
  params: { slug: string };
}) {
  const [{ album, photos }, albums] = await Promise.all([
    getAlbum(slug),
    getAlbums()
  ]);
  // neighbours in the order of places.json, wrapping around at the ends
  const at = albums.findIndex(a => a.title === album.title);
  const previous = albums[(at - 1 + albums.length) % albums.length];
  const next = albums[(at + 1) % albums.length];

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-wider text-ink/60 hover:text-ink"
        >
          ← Back to Nepal Map
        </Link>
        <div className="mb-12 mt-8">
          <h1 className="font-serif text-6xl sm:text-8xl">{album.title}</h1>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/50">
            {provinceAt(album.lng, album.lat)} Province • {album.lat.toFixed(4)}
            ° N, {album.lng.toFixed(4)}° E • {photoCount(album.photoCount)}
          </p>
          {(album.date || album.description) && (
            <p className="mt-3 text-ink/70">
              {[album.date, album.description].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>

        {photos.length === 0 ? (
          <p className="text-ink/40">
            No photos yet. Add images to public/pictures/{album.title}
          </p>
        ) : photos.length === 1 ? (
          // one photo gets the middle of the page to itself
          <div className="mx-auto max-w-3xl">
            <PhotoGrid photos={photos} columns="" />
          </div>
        ) : (
          <PhotoGrid photos={photos} columns="sm:columns-2" />
        )}

        <nav className="mt-16 flex justify-between gap-4 border-t border-ink/10 pt-5 font-mono text-xs uppercase tracking-wider">
          <Link
            href={`/${titleToSlug(previous.title)}`}
            className="hover:text-amber-500"
          >
            ← {previous.title}
          </Link>
          <Link
            href={`/${titleToSlug(next.title)}`}
            className="text-right hover:text-amber-500"
          >
            {next.title} →
          </Link>
        </nav>
      </div>
    </PageShell>
  );
}
