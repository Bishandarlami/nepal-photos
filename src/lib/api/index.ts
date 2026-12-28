// Reads photos from `public/pictures/<Place name>/`. Runs only on the server.
import fs from 'fs';
import path from 'path';
import exifr from 'exifr';
import { imageSize } from 'image-size';
import places from '@/data/places.json';
import { Album, Photo } from '@/types';
import { titleToSlug } from './slug';

const PICTURES_DIR = path.join(process.cwd(), 'public', 'pictures');
const IMAGE_FILE = /\.(jpe?g|png|webp|gif|avif)$/i;
// Set in next.config.mjs, needed when the site lives in a sub-folder (GitHub Pages)
const BASE_PATH = process.env.BASE_PATH ?? '';

type Place = {
  lat: number;
  lng: number;
  label?: number[];
  valley?: boolean;
  date?: string;
  description?: string;
};

/**
 * Folders that match a place in places.json, in the same order as that file.
 * Any other folder is ignored, so the site only shows Nepal.
 */
function listPlaces() {
  if (!fs.existsSync(PICTURES_DIR)) return [];
  const folders = fs
    .readdirSync(PICTURES_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);

  return Object.entries(places as Record<string, Place>).flatMap(
    ([name, place]) => {
      const folder = folders.find(f => titleToSlug(f) === titleToSlug(name));
      return folder ? [{ name, folder, place }] : [];
    }
  );
}

async function readExif(file: Buffer) {
  try {
    const data = await exifr.parse(file, [
      'FocalLength',
      'FNumber',
      'ExposureTime',
      'ISO'
    ]);
    if (!data) return null;
    const { FocalLength, FNumber, ExposureTime, ISO } = data;
    const parts = [
      FocalLength && `${Math.round(FocalLength)}mm`,
      FNumber && `f/${Number(FNumber.toFixed(1))}`,
      ExposureTime &&
        (ExposureTime < 1
          ? `1/${Math.round(1 / ExposureTime)}s`
          : `${ExposureTime}s`),
      ISO && `ISO ${ISO}`
    ].filter(Boolean);
    return parts.length ? parts.join(' • ') : null;
  } catch {
    return null;
  }
}

async function readPhotos(folder: string, place: string) {
  const dir = path.join(PICTURES_DIR, folder);
  const photos: Array<Photo> = [];

  for (const file of fs.readdirSync(dir).sort()) {
    if (file.startsWith('.')) continue;
    if (!IMAGE_FILE.test(file)) {
      console.warn(`Skipped ${folder}/${file}: use .jpg, .png or .webp`);
      continue;
    }

    try {
      const buffer = fs.readFileSync(path.join(dir, file));
      const size = imageSize(buffer);
      if (!size.width || !size.height) continue;
      // phone photos are often stored sideways, with a "rotate me" flag
      const rotated = (size.orientation ?? 1) >= 5;
      photos.push({
        url: `${BASE_PATH}/pictures/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`,
        width: rotated ? size.height : size.width,
        height: rotated ? size.width : size.height,
        place,
        exif: await readExif(buffer)
      });
    } catch {
      console.warn(`Skipped ${folder}/${file}: could not read the image`);
    }
  }

  return photos;
}

function toAlbum(name: string, place: Place, photos: Array<Photo>): Album {
  return {
    title: name,
    lat: place.lat,
    lng: place.lng,
    label: place.label ?? [0, 0],
    valley: place.valley ?? false,
    date: place.date ?? null,
    description: place.description ?? null,
    photoCount: photos.length,
    cover: photos[0]?.url ?? null
  };
}

export async function getAlbums() {
  return Promise.all(
    listPlaces().map(async ({ name, folder, place }) =>
      toAlbum(name, place, await readPhotos(folder, name))
    )
  );
}

export async function getAlbum(slug: string) {
  const match = listPlaces().find(({ name }) => titleToSlug(name) === slug);
  if (!match) throw new Error(`No folder in public/pictures for '${slug}'`);
  const photos = await readPhotos(match.folder, match.name);
  return { album: toAlbum(match.name, match.place, photos), photos };
}

export async function getAllPhotos() {
  const all = await Promise.all(
    listPlaces().map(({ name, folder }) => readPhotos(folder, name))
  );
  return all.flat();
}
