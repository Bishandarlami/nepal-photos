import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ExploreView, Overview } from '@/components/explore-view';
import { getAlbums } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Explore the map — Bishan Darlami Magar'
};

export default async function Explore() {
  const albums = await getAlbums();

  return (
    <Suspense fallback={<Overview albums={albums} />}>
      <ExploreView albums={albums} />
    </Suspense>
  );
}
