// Choose what the landing page shows.
// Write each photo as 'Folder/file-name.jpg', exactly as it is in public/pictures.
// Leave things empty and the page picks photos for you.
export const home: {
  hero: string;
  selected: Array<{ photo: string; caption?: string }>;
} = {
  // one wide photo, e.g. 'Pokhara/lake.jpg'
  hero: '',
  // 3 to 5 photos, e.g. { photo: 'Gorkha/morning.jpg', caption: 'Your words here' }
  selected: []
};
