import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { AtlasIndex } from '@/components/atlas-index';
import { home } from '@/data/home';
import { contactLinks, site } from '@/data/site';
import { statement } from '@/data/text';
import { FadeImg } from '@/components/fade-img';
import { PlateButton, PlateViewer } from '@/components/plate-viewer';
import { toSlides } from '@/lib/gallery/photo-tile';
import { getAlbums, getAllPhotos } from '@/lib/api';
import { titleToSlug } from '@/lib/api/slug';
import { PageShell } from '@/lib/gallery/page-shell';
import { project, provinceAt, provinces } from '@/lib/map/geo';
import { Album, Photo } from '@/types';

const PORTRAIT = 'images/bishan.jpg';
/** the three valley dots sit almost on top of each other, so spread them */
const NUDGE: Record<string, [number, number]> = {
  Kathmandu: [0, -0.08],
  Lalitpur: [-0.07, 0.07],
  Bhaktapur: [0.1, 0.03]
};

const label = 'font-mono text-xs uppercase tracking-widest md:text-[13px]';
const arrowLink =
  'whitespace-nowrap border-b border-accent py-2 font-mono text-xs uppercase tracking-wider hover:text-accent md:text-sm';
const frame = 'mx-auto max-w-[1380px] px-6 md:px-10';
const rule = 'border-b border-line';

type Plate = Photo & { caption?: string };

/** Finds the photo written as 'Folder/file.jpg' in src/data/home.ts */
function findPhoto(photos: Array<Photo>, name: string) {
  if (!name) return;
  const match = photos.find(photo =>
    decodeURIComponent(photo.url).endsWith(`/pictures/${name}`)
  );
  if (!match) console.warn(`home.ts: no photo at public/pictures/${name}`);
  return match;
}

/**
 * Your choices from home.ts first. Otherwise a tall photo from the valley,
 * then wide ones from Pokhara and Solukhumbu.
 */
function pickPlates(photos: Array<Photo>, hero?: Photo) {
  const plates: Array<Plate> = home.selected.flatMap(({ photo, caption }) => {
    const match = findPhoto(photos, photo);
    return match ? [{ ...match, caption }] : [];
  });

  const wishes = [
    { places: ['Kathmandu', 'Bhaktapur', 'Lalitpur'], tall: true },
    { places: ['Pokhara'], tall: false },
    { places: ['Solukhumbu'], tall: false }
  ];
  for (const { places, tall } of wishes.slice(plates.length)) {
    const free = photos.filter(p => p !== hero && !plates.includes(p));
    const local = places.flatMap(name => free.filter(p => p.place === name));
    const next =
      local.find(p => p.height > p.width === tall) ?? local[0] ?? free[0];
    if (next) plates.push(next);
  }
  return plates.slice(0, 3);
}

/** Province borders, grid lines and dot positions for the flat map */
function drawAtlas(albums: Array<Album>) {
  // SVG counts downwards, so north is negative
  const point = (lng: number, lat: number) => {
    const [x, y] = project(lng, lat);
    return [x, -y];
  };
  const rings = provinces.flatMap(province =>
    province.polygons.map(polygon => polygon[0].map(p => point(p[0], p[1])))
  );
  const xs = rings.flat().map(p => p[0]);
  const ys = rings.flat().map(p => p[1]);
  const left = Math.min(...xs) - 0.45;
  const top = Math.min(...ys) - 0.35;

  return {
    box: [
      left,
      top,
      Math.max(...xs) + 0.2 - left,
      Math.max(...ys) + 0.35 - top
    ] as [number, number, number, number],
    meridians: [81, 83, 85, 87].map(lng => ({
      at: point(lng, 28)[0],
      text: `${lng}° E`
    })),
    parallels: [27, 28, 29, 30].map(lat => ({
      at: point(84, lat)[1],
      text: `${lat}° N`
    })),
    outline: rings.map(
      ring =>
        `M${ring.map(p => p.map(v => v.toFixed(3)).join(' ')).join('L')}Z`
    ),
    places: albums.map(album => {
      const [x, y] = point(album.lng, album.lat);
      const [dx, dy] = NUDGE[album.title] ?? [0, 0];
      return {
        title: album.title,
        slug: titleToSlug(album.title),
        count: album.photoCount,
        cover: album.cover,
        x: x + dx,
        y: y + dy
      };
    })
  };
}

export default async function Landing() {
  const [albums, photos] = await Promise.all([getAlbums(), getAllPhotos()]);

  const hero =
    findPhoto(photos, home.hero) ??
    photos.find(photo => photo.width > photo.height) ??
    photos[0];
  const plates = pickPlates(photos, hero);

  const hasPortrait = fs.existsSync(
    path.join(process.cwd(), 'public', PORTRAIT)
  );

  // the lead photograph and the plates share one viewer
  const shown = Array.from(new Set([hero, ...plates])).flatMap(p =>
    p ? [p] : []
  );
  const slideOf = (photo: Photo) => shown.findIndex(p => p.url === photo.url);

  const plate = (photo: Plate, i: number, lead = false) => {
    const album = albums.find(a => a.title === photo.place)!;
    const where = album.valley
      ? 'Kathmandu Valley'
      : `${photo.place}, ${provinceAt(album.lng, album.lat)}`;
    const details = [photo.date?.slice(0, 4), photo.camera, photo.exif]
      .filter(Boolean)
      .join(' • ');
    return (
      // the lead plate stretches so both columns end on the same line
      <figure
        key={photo.url}
        className={
          lead
            ? 'flex flex-col md:row-span-2'
            : i === 1
              ? 'md:pr-8'
              : 'md:self-end md:pl-8'
        }
      >
        <PlateButton
          index={slideOf(photo)}
          label={`Open plate ${i + 1}, ${photo.place}, full size`}
          className={`relative block w-full overflow-hidden bg-surface ${lead ? 'aspect-[4/5] md:aspect-auto md:flex-1' : 'aspect-[3/2]'}`}
        >
          <FadeImg
            src={photo.url}
            alt={photo.caption || `Photograph from ${photo.place}`}
            className="absolute inset-0 h-full w-full object-cover hover:scale-[1.02]"
          />
        </PlateButton>
        <figcaption className="mt-2">
          <p className={`font-medium ${label}`}>
            <Link
              href={`/${titleToSlug(photo.place)}`}
              className="hover:text-accent"
            >
              Plate {String(i + 1).padStart(2, '0')} — {where} →
            </Link>
          </p>
          {photo.caption && (
            <p className="mt-1 font-serif text-xl">{photo.caption}</p>
          )}
          {details && (
            <p className="mt-1 font-mono text-xs opacity-80">{details}</p>
          )}
        </figcaption>
      </figure>
    );
  };

  return (
    <PageShell bare>
      <PlateViewer slides={toSlides(shown)}>
      {/* masthead, then the lead photograph */}
      <section className={rule}>
        <div
          className={`flex flex-col gap-5 py-7 md:flex-row md:items-end md:justify-between ${frame}`}
        >
          <h1 className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Nepal, through my lens.
          </h1>
          <div className="md:max-w-md">
            <p className="max-w-md text-base leading-relaxed md:text-lg">
              Photographs from across Nepal, indexed by the districts where they
              were made.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
              <Link href="/explore?view=atlas" className={arrowLink}>
                Open 3D atlas →
              </Link>
              {photos.length > 0 && (
                <Link href="/archive" className={arrowLink}>
                  Browse the archive ({photos.length}) →
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className={rule}>
        <figure className={`pb-8 pt-6 ${frame}`}>
          {hero ? (
            <PlateButton
              index={slideOf(hero)}
              label={`Open the lead photograph from ${hero.place} full size`}
              className="block w-full"
            >
              <FadeImg
                src={hero.url}
                alt={`Photograph from ${hero.place}`}
                className="aspect-[4/3] w-full bg-surface object-cover md:aspect-auto md:h-[66svh] md:min-h-[380px]"
              />
            </PlateButton>
          ) : (
            <p className="bg-surface px-10 py-40 text-center text-muted">
              Add photos to public/pictures to fill this page.
            </p>
          )}
          <figcaption
            className={`mt-3 flex flex-wrap justify-between gap-2 text-muted ${label}`}
          >
            <span>Plate 00{hero ? ` — ${hero.place}` : ''}</span>
            <span>28.3949° N, 84.1240° E · {albums.length} districts</span>
          </figcaption>
        </figure>
      </section>

      {plates.length > 0 && (
        <section className={rule}>
          <div className={`py-12 ${frame}`}>
            <div
              className={`mb-6 flex justify-between gap-4 text-muted ${label}`}
            >
              <h2>01 / Selected plates</h2>
              <p>
                Curated sequence [01—{String(plates.length).padStart(2, '0')}]
              </p>
            </div>
            {/* the lead photo spans both rows, so the bottoms always meet */}
            <div className="grid gap-8 md:grid-cols-[11fr_10fr] md:grid-rows-[auto_auto]">
              {plate(plates[0], 0, true)}
              {plates[1] && plate(plates[1], 1)}
              {plates[2] && plate(plates[2], 2)}
            </div>
          </div>
        </section>
      )}

      <section className={rule}>
        <div className={`py-12 ${frame}`}>
          <AtlasIndex {...drawAtlas(albums)} />
        </div>
      </section>

      {/* colophon */}
      <section className={rule}>
        <div className={`grid gap-8 py-12 lg:grid-cols-12 ${frame}`}>
          <figure className="lg:col-span-3">
            {hasPortrait ? (
              <img
                src={`${process.env.BASE_PATH ?? ''}/${PORTRAIT}`}
                alt={site.name}
                className="aspect-[3/4] w-full max-w-[240px] object-cover"
              />
            ) : (
              <div className="grid aspect-[3/4] w-full max-w-[240px] place-items-center bg-surface p-4 text-center font-mono text-xs text-muted">
                Add public/{PORTRAIT}
              </div>
            )}
            <figcaption className={`mt-2 text-muted ${label}`}>
              Fig. 00 — Kathmandu
            </figcaption>
          </figure>

          <div className="lg:col-span-6">
            <p className={`text-muted ${label}`}>03 / Colophon</p>
            {statement.map(text => (
              <p
                key={text}
                className="mt-4 max-w-xl font-serif text-xl leading-snug md:text-2xl"
              >
                {text}
              </p>
            ))}
            <Link href="/about" className={`mt-6 inline-block ${arrowLink}`}>
              Read full bio &amp; notes →
            </Link>
          </div>

          <dl className="border-t border-line lg:col-span-3">
            {[
              ['Location', 'Kathmandu, Nepal'],
              [
                'Archive',
                `${albums.length} Districts / ${photos.length} Frames`
              ]
            ].map(([term, value]) => (
              <div key={term} className="border-b border-line py-3">
                <dt className="font-mono text-xs uppercase tracking-widest text-muted">{term}</dt>
                <dd className="mt-1 text-sm md:text-base">{value}</dd>
              </div>
            ))}
            {contactLinks.map(([text, href]) => (
              <div key={text} className="border-b border-line py-3">
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs uppercase tracking-widest hover:text-accent"
                >
                  {text.endsWith('↗') ? text : `${text} ↗`}
                </a>
              </div>
            ))}
          </dl>
        </div>
      </section>
      </PlateViewer>
    </PageShell>
  );
}
