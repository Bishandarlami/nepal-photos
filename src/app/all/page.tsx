import { getAlbums, getAllPhotos } from '@/lib/api';
import { AllPhotos } from '@/lib/gallery/all-photos';
import { PageShell } from '@/lib/gallery/page-shell';

export default async function All() {
  const [albums, photos] = await Promise.all([getAlbums(), getAllPhotos()]);

  return (
    <PageShell view="grid">
      <AllPhotos photos={photos} places={albums.map(album => album.title)} />
    </PageShell>
  );
}
