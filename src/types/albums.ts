export type Photo = {
  url: string;
  width: number;
  height: number;
  place: string;
  /** e.g. "35mm • f/1.8 • 1/1000s • ISO 100", read from the file itself */
  exif: string | null;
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
};

export type AlbumList = Array<Album>;
