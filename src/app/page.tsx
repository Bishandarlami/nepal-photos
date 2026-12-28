import dynamic from 'next/dynamic';
import { getAlbums } from '@/lib/api';

const NepalMap = dynamic(() => import('@/lib/map/nepal-map'), {
  ssr: false
});

export default async function Page() {
  const albums = await getAlbums();

  return (
    <main role="main">
      <NepalMap albums={albums} />
    </main>
  );
}
