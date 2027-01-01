import type { Metadata } from 'next';
import { getAlbums, getAllPhotos } from '@/lib/api';
import { AllPhotos } from '@/lib/gallery/all-photos';
import { PageShell } from '@/lib/gallery/page-shell';

export const metadata: Metadata = {
  title: 'Archive of photographs — Bishan Darlami Magar'
};

export default async function Archive() {
  const [albums, photos] = await Promise.all([getAlbums(), getAllPhotos()]);

  return (
    <PageShell>
      <div className="mx-auto mb-6 max-w-7xl">
        <h1 className="font-serif text-4xl md:text-5xl">Archive</h1>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-ink/75 md:text-lg">
          A collection of photographs documenting places, people, and moments
          across Nepal.
        </p>
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-muted md:text-[13px]">
          All photographs · {photos.length} frames
        </p>
      </div>
      <AllPhotos photos={photos} places={albums.map(album => album.title)} />
    </PageShell>
  );
}
