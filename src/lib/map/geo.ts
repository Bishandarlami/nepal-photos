// Turns latitude/longitude into positions in the 3D scene
import districtData from '@/data/districts.json';
import nepal from '@/data/nepal.json';

const CENTER_LNG = 84.13;
const CENTER_LAT = 28.4;
const LNG_SCALE = Math.cos((CENTER_LAT * Math.PI) / 180);

export const MAP_DEPTH = 0.28;

export function project(lng: number, lat: number): [number, number] {
  return [(lng - CENTER_LNG) * LNG_SCALE, lat - CENTER_LAT];
}

type Ring = Array<[number, number]>;

export const provinces = (
  nepal.features as unknown as Array<{
    properties: { name: string };
    geometry: { type: string; coordinates: any };
  }>
).map(({ properties, geometry }) => ({
  name: properties.name,
  polygons: (geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates) as Array<Array<Ring>>
}));

function inRing(lng: number, lat: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function provinceAt(lng: number, lat: number) {
  return provinces.find(province =>
    province.polygons.some(polygon => inRing(lng, lat, polygon[0]))
  )?.name;
}

/** Middle of a province's bounding box, for the header read-out */
export function provinceCentre(name: string) {
  const points = provinces
    .find(province => province.name === name)!
    .polygons.flatMap(polygon => polygon[0]);
  const middle = (i: 0 | 1) => {
    const values = points.map(point => point[i]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  return { lng: middle(0), lat: middle(1) };
}

export type Belt = 'mountain' | 'hill' | 'terai';

/** How tall each terrain belt stands, so the land rises toward the Himalayas */
export const BELT_DEPTH: Record<Belt, number> = {
  mountain: 0.42,
  hill: 0.28,
  terai: 0.18
};

export const districts = (
  districtData.features as unknown as Array<{
    properties: { belt: Belt; province: string };
    geometry: { type: string; coordinates: any };
  }>
).map(({ properties, geometry }) => ({
  ...properties,
  polygons: (geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates) as Array<Array<Ring>>
}));

/** Height of the land under a point */
export function depthAt(lng: number, lat: number) {
  const district = districts.find(d =>
    d.polygons.some(polygon => inRing(lng, lat, polygon[0]))
  );
  return BELT_DEPTH[district?.belt ?? 'hill'];
}
