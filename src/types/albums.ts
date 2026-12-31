export type Photo = {
  url: string;
  width: number;
  height: number;
  place: string;
  /** e.g. "35mm • f/1.8 • 1/1000s • ISO 100", read from the file itself */
  exif: string | null;
  camera?: string;
  lens?: string;
  /** "2025-10-04", when the file records it */
  date?: string;
  /** words the archive search looks through */
  words: string;
};

export type Album = {
  /** Same as the folder name inside `public/pictures` */
  title: string;
  lat: number;
  lng: number;
  /** moves the map name tag [right, down] in pixels */
  label: number[];
  /** grouped under one "Kathmandu Valley" pin until you zoom in */
  valley: boolean;
  date: string | null;
  description: string | null;
  photoCount: number;
  cover: string | null;
  /** the first few photos, shown on the map */
  previews: Array<string>;
};

export type AlbumList = Array<Album>;
