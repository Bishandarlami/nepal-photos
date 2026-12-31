import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { getAlbums } from '@/lib/api';

const NepalMap = dynamic(() => import('@/lib/map/nepal-map'), {
  ssr: false
});

export const metadata: Metadata = {
  title: 'Explore the map — Bishan Darlami Magar'
};

export default async function Explore() {
  const albums = await getAlbums();

  return (
    <main role="main">
      <NepalMap albums={albums} />
    </main>
  );
}
