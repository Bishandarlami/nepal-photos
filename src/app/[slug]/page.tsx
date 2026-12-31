import type { Metadata } from 'next';
import Link from 'next/link';
import { photoCount, site } from '@/data/site';
import { placeNotes } from '@/data/text';
import { getAlbum, getAlbums } from '@/lib/api';
import { titleToSlug } from '@/lib/api/slug';
import { PageShell } from '@/lib/gallery/page-shell';
import { PhotoEssay } from '@/lib/gallery/photo-essay';
import { provinceAt } from '@/lib/map/geo';

export const dynamicParams = false;

type Props = { params: { slug: string } };

export async function generateStaticParams() {
  const albums = await getAlbums();
  return albums.map(album => ({ slug: titleToSlug(album.title) }));
}

/** Its own tab title and link preview for every gallery */
export async function generateMetadata({
  params: { slug }
}: Props): Promise<Metadata> {
  const { album } = await getAlbum(slug);
  const title = `${album.title} — ${site.name}`;
  const description =
    placeNotes[album.title] ?? `Photographs from ${album.title}, Nepal.`;
  // site.url already ends with the sub-folder, so drop it from the photo link
  const cover =
    album.cover?.slice((process.env.BASE_PATH ?? '').length) ?? '/og-image.jpg';
  const images = [`${site.url || 'http://localhost:3000'}${cover}`];

  return {
    title,
    description,
    openGraph: { title, description, images, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images }
  };
}

export default async function AlbumPage({ params: { slug } }: Props) {
  const [{ album, photos }, albums] = await Promise.all([
    getAlbum(slug),
    getAlbums()
  ]);
  // neighbours in the order of places.json, wrapping around at the ends
  const at = albums.findIndex(a => a.title === album.title);
  const number = (i: number) => String(i + 1).padStart(2, '0');
  const before = (at - 1 + albums.length) % albums.length;
  const after = (at + 1) % albums.length;
  const province = provinceAt(album.lng, album.lat);
  const small =
    'font-mono text-xs uppercase tracking-wider text-muted md:text-[13px]';

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Breadcrumb" className={`flex flex-wrap gap-2 ${small}`}>
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link href="/explore" className="hover:text-ink">
            Nepal map
          </Link>
          <span aria-hidden>/</span>
          <span>{province} Province</span>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-ink">
            {album.title}
          </span>
        </nav>

        <div className="mb-10 mt-8 grid gap-4 border-b border-line pb-8 md:grid-cols-[1fr_1fr] md:items-end">
          <div>
            <p className={small}>
              District {number(at)} of {number(albums.length - 1)}
            </p>
            <h1 className="mt-2 font-serif text-4xl md:text-5xl">
              {album.title}
            </h1>
          </div>
          <div>
            {placeNotes[album.title] && (
              <p className="text-base leading-relaxed md:text-lg">
                {placeNotes[album.title]}
              </p>
            )}
            {(album.date || album.description) && (
              <p className="mt-2 text-sm text-muted">
                {[album.date, album.description].filter(Boolean).join(' • ')}
              </p>
            )}
            <p className={`mt-3 ${small}`}>
              {album.lat.toFixed(4)}° N, {album.lng.toFixed(4)}° E •{' '}
              {photoCount(album.photoCount)}
            </p>
          </div>
        </div>

        {photos.length === 0 ? (
          <p className="text-muted">
            No photos yet. Add images to public/pictures/{album.title}
          </p>
        ) : (
          <PhotoEssay photos={photos} />
        )}

        <nav className="mt-16 grid grid-cols-2 gap-4 border-t border-line pt-5">
          <Link
            href={`/${titleToSlug(albums[before].title)}`}
            className="group"
          >
            <span className={small}>← Previous district</span>
            <span className="mt-1 block font-serif text-2xl group-hover:text-accent">
              {number(before)} {albums[before].title}
            </span>
          </Link>
          <Link
            href={`/${titleToSlug(albums[after].title)}`}
            className="group text-right"
          >
            <span className={small}>Next district →</span>
            <span className="mt-1 block font-serif text-2xl group-hover:text-accent">
              {number(after)} {albums[after].title}
            </span>
          </Link>
        </nav>
      </div>
    </PageShell>
  );
}
