'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { Album } from '@/types';
import { titleToSlug } from '@/lib/api/slug';
import { photoCount } from '@/data/site';
import { SiteFooter, SiteHeader } from '../site-header';
import { Theme, useTheme } from '../theme';
import {
  BELT_DEPTH,
  depthAt,
  districts,
  project,
  provinceAt,
  provinceCentre
} from './geo';

const VALLEY = 'Kathmandu Valley';
/** closer than this, the valley pin splits into its three places */
const SPLIT_DISTANCE = 4;
const BEVEL = 0.02;
/** the active province rises by this factor */
const RAISE = 1.1;
/** name tag positions on phones, where only these show until you zoom in */
const PHONE_LABELS: Record<string, number[]> = {
  Pokhara: [-28, -6],
  'Kathmandu Valley': [4, -34],
  Solukhumbu: [-10, 40]
};

const COLORS = {
  dark: {
    land: '#181a20',
    side: '#0f1115',
    edge: '#3d4455',
    active: '#2e2215',
    activeEdge: '#d97706',
    accent: '#f59e0b'
  },
  light: {
    land: '#e9e5dc',
    side: '#cfc9bd',
    edge: '#a8a195',
    active: '#e8a08f',
    activeEdge: '#c2452b',
    accent: '#c2452b'
  }
};
type Colors = (typeof COLORS)[Theme];

type Spot = { title: string; lat: number; lng: number; label: number[] };

/** A point on top of the land at this place */
function position(spot: { lat: number; lng: number }, lift = 0) {
  const [x, y] = project(spot.lng, spot.lat);
  return new THREE.Vector3(x, depthAt(spot.lng, spot.lat) + BEVEL + lift, -y);
}

function District({
  district,
  active,
  colors,
  onHover
}: {
  district: (typeof districts)[number];
  active: boolean;
  colors: Colors;
  onHover: (name?: string) => void;
}) {
  const depth = BELT_DEPTH[district.belt];
  const shapes = useMemo(
    () =>
      district.polygons.map(
        ([outline]) =>
          new THREE.Shape(
            outline.map(
              ([lng, lat]) => new THREE.Vector2(...project(lng, lat))
            )
          )
      ),
    [district]
  );
  const borders = useMemo(
    () =>
      shapes.map(shape =>
        new THREE.BufferGeometry().setFromPoints(
          shape
            .getPoints()
            .map(p => new THREE.Vector3(p.x, p.y, depth + BEVEL + 0.003))
        )
      ),
    [shapes, depth]
  );

  return (
    // shapes are drawn upright, then laid flat
    <mesh
      rotation-x={-Math.PI / 2}
      scale-z={active ? RAISE : 1}
      onPointerOver={event => {
        event.stopPropagation();
        onHover(district.province);
      }}
      onPointerOut={() => onHover(undefined)}
    >
      <extrudeGeometry
        args={[
          shapes,
          {
            depth,
            bevelEnabled: true,
            bevelThickness: BEVEL,
            bevelSize: 0.008,
            bevelSegments: 2
          }
        ]}
      />
      {/* extruded shapes use one material for the top, one for the walls */}
      <meshStandardMaterial
        attach="material-0"
        color={active ? colors.active : colors.land}
        roughness={0.85}
      />
      <meshStandardMaterial
        attach="material-1"
        color={active ? colors.active : colors.side}
        roughness={0.85}
      />
      {borders.map((points, i) => (
        <lineLoop key={i} geometry={points} raycast={() => null}>
          <lineBasicMaterial color={active ? colors.activeEdge : colors.edge} />
        </lineLoop>
      ))}
    </mesh>
  );
}

/**
 * The hit area and the name tag never move. Only the drawn pin animates, so
 * hovering can't push it out from under the pointer and make it bounce.
 */
function PinMarker({
  spot,
  active,
  cluster,
  colors,
  onHover,
  onSelect
}: {
  spot: Spot;
  active: boolean;
  cluster?: boolean;
  colors: Colors;
  onHover: (title?: string) => void;
  onSelect: (title: string) => void;
}) {
  const hitbox = useRef<THREE.Mesh>(null);
  const stem = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Mesh>(null);
  const label = useRef<HTMLButtonElement>(null);
  const anchor = useMemo(() => position(spot), [spot]);
  const phone = useThree(state => state.size.width < 640);
  const [near, setNear] = useState(false);
  const height = 0.22;

  useFrame(({ camera }, delta) => {
    if (!hitbox.current || !stem.current || !head.current) return;
    // smaller as the camera gets closer
    const s = THREE.MathUtils.clamp(
      camera.position.distanceTo(anchor) / 12,
      0.45,
      1.1
    );
    const isNear = camera.position.distanceTo(anchor) < 6;
    if (isNear !== near) setNear(isNear);
    const ease = Math.min(10 * delta, 1);
    const y = THREE.MathUtils.lerp(
      head.current.position.y,
      height * s + (active ? 0.1 * s : 0),
      ease
    );
    head.current.position.y = y;
    head.current.scale.setScalar(
      THREE.MathUtils.lerp(
        head.current.scale.x,
        s * (active ? 1.15 : 1) * (cluster ? 1.4 : 1),
        ease
      )
    );
    stem.current.position.y = y / 2;
    stem.current.scale.set(s, y, s);
    hitbox.current.position.y = (height * s) / 2;
    // fingers need a bigger target than a mouse
    const reach = phone ? 2 : 1;
    hitbox.current.scale.set(s * reach, height * s * 2, s * reach);

    // hide a name tag once it would reach into the header or the dock
    if (label.current) {
      const tag = label.current.getBoundingClientRect();
      const header = document.querySelector('header')!.getBoundingClientRect();
      label.current.style.visibility =
        tag.top < header.bottom + 8 || tag.bottom > innerHeight - 90
          ? 'hidden'
          : 'visible';
    }
  });

  const enter = () => {
    onHover(spot.title);
    document.body.style.cursor = 'pointer';
  };
  const leave = () => {
    onHover(undefined);
    document.body.style.cursor = 'auto';
  };
  useEffect(() => () => void (document.body.style.cursor = 'auto'), []);

  const showTag = !phone || active || near || spot.title in PHONE_LABELS;
  const [tagX, tagY] =
    phone && !near ? (PHONE_LABELS[spot.title] ?? spot.label) : spot.label;

  return (
    <group position={anchor}>
      <mesh
        ref={hitbox}
        onPointerOver={event => {
          event.stopPropagation();
          enter();
        }}
        onPointerOut={leave}
        onClick={event => {
          event.stopPropagation();
          onSelect(spot.title);
        }}
      >
        <cylinderGeometry args={[0.13, 0.13, 1, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh ref={stem} raycast={() => null}>
        <cylinderGeometry args={[0.006, 0.006, 1, 8]} />
        <meshBasicMaterial color={colors.accent} />
      </mesh>
      <mesh ref={head} raycast={() => null}>
        <sphereGeometry args={[0.06, 24, 24]} />
        <meshBasicMaterial color={colors.accent} />
      </mesh>

      {/* the wrapper must not catch the mouse, or it covers the pin */}
      <Html
        position-y={height + 0.07}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <button
          ref={label}
          onClick={() => onSelect(spot.title)}
          onMouseEnter={enter}
          onMouseLeave={leave}
          style={{ translate: `${tagX}px ${tagY}px` }}
          className={`pointer-events-auto -translate-y-1/2 whitespace-nowrap border bg-black/75 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md
            ${active ? 'border-amber-400' : 'border-white/15'}
            ${showTag ? '' : 'hidden'}`}
        >
          {spot.title}
        </button>
      </Html>
    </group>
  );
}

/** Circles that spread out from the chosen place */
function Rings({ spot, color }: { spot: Spot; color: string }) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock, camera }) => {
    const reach = THREE.MathUtils.clamp(
      camera.position.length() / 14,
      0.2,
      0.5
    );
    group.current?.children.forEach((child, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 3) % 1;
      child.scale.setScalar(0.04 + t * reach);
      const material = (child as THREE.Mesh).material as THREE.Material;
      material.opacity = (1 - t) * 0.8;
    });
  });

  return (
    <group
      ref={group}
      position={position(spot, depthAt(spot.lng, spot.lat) * (RAISE - 1) + 0.01)}
    >
      {[0, 1, 2].map(i => (
        <mesh key={i} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.88, 1, 48]} />
          <meshBasicMaterial color={color} transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** A moving dashed line that jumps from one place to the next */
function Arc({ from, to, color }: { from: Spot; to: Spot; color: string }) {
  const line = useRef<any>(null);
  const points = useMemo(() => {
    const start = position(from);
    const end = position(to);
    const middle = start.clone().lerp(end, 0.5);
    middle.y += 0.1 + start.distanceTo(end) * 0.35;
    return new THREE.QuadraticBezierCurve3(start, middle, end).getPoints(40);
  }, [from, to]);

  useFrame((_, delta) => {
    if (line.current) line.current.material.dashOffset -= delta * 0.12;
  });

  return (
    <Line
      ref={line}
      points={points}
      color={color}
      transparent
      opacity={0.55}
      lineWidth={1}
      dashed
      dashSize={0.06}
      gapSize={0.05}
    />
  );
}

/**
 * Flies to the chosen place, or back out to the whole country.
 * After arriving, the visitor can still drag and zoom.
 */
function CameraRig({
  target,
  resetKey,
  onSplit
}: {
  target?: Spot;
  resetKey: number;
  onSplit: (split: boolean) => void;
}) {
  const camera = useThree(state => state.camera);
  const size = useThree(state => state.size);
  const controls = useThree(state => state.controls) as any;
  const flight = useRef<{ position: THREE.Vector3; look: THREE.Vector3 }>();
  const split = useRef(false);

  useEffect(() => {
    if (target) {
      const look = position(target);
      const offset =
        target.title === VALLEY
          ? new THREE.Vector3(0, 1.2, 0.95)
          : new THREE.Vector3(0, 1.6, 1.25);
      flight.current = { position: look.clone().add(offset), look };
    } else {
      const halfFov = THREE.MathUtils.degToRad(35 / 2);
      // on tall phone screens, pull back just far enough to fit east to west
      const width = size.width < 640 ? 8.1 : 9.4;
      const distance = Math.max(
        width / 2 / (Math.tan(halfFov) * (size.width / size.height)),
        7.5
      );
      flight.current = {
        position: new THREE.Vector3(0, distance * 0.8, distance * 0.6),
        look: new THREE.Vector3()
      };
    }
  }, [target, resetKey, size.width, size.height]);

  useEffect(() => {
    // dragging or zooming takes over from the animation
    const stop = () => (flight.current = undefined);
    controls?.addEventListener('start', stop);
    return () => controls?.removeEventListener('start', stop);
  }, [controls]);

  useFrame((_, delta) => {
    if (!controls) return;

    const isClose =
      camera.position.distanceTo(controls.target) < SPLIT_DISTANCE;
    if (isClose !== split.current) {
      split.current = isClose;
      onSplit(isClose);
    }

    if (!flight.current) return;
    const step = 1 - Math.exp(-3.5 * Math.min(delta, 0.1));
    camera.position.lerp(flight.current.position, step);
    controls.target.lerp(flight.current.look, step);
    controls.update();
    if (camera.position.distanceTo(flight.current.position) < 0.01) {
      flight.current = undefined;
    }
  });

  return null;
}

function NepalMap({ albums }: { albums: Array<Album> }) {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const colors = COLORS[theme];

  const [hoveredTitle, setHoveredTitle] = useState<string>();
  // "View on map" in the photo viewer arrives with ?place=pokhara
  const [selectedTitle, setSelectedTitle] = useState<string | undefined>(() => {
    const place = new URLSearchParams(window.location.search).get('place');
    return albums.find(album => titleToSlug(album.title) === place)?.title;
  });
  const [hoveredProvince, setHoveredProvince] = useState<string>();
  const [resetKey, setResetKey] = useState(0);
  const [split, setSplit] = useState(false);

  const valley = useMemo<Spot | undefined>(() => {
    const members = albums.filter(album => album.valley);
    if (members.length < 2) return;
    const average = (key: 'lat' | 'lng') =>
      members.reduce((sum, a) => sum + a[key], 0) / members.length;
    return {
      title: VALLEY,
      lat: average('lat'),
      lng: average('lng'),
      label: [0, 0]
    };
  }, [albums]);

  const spots: Array<Spot> = valley ? [...albums, valley] : albums;
  const selected = spots.find(spot => spot.title === selectedTitle);
  const active = spots.find(
    spot => spot.title === (hoveredTitle ?? selectedTitle)
  );
  const selectedAlbum = albums.find(album => album.title === selectedTitle);

  const visible: Array<Spot> =
    valley && !split
      ? [...albums.filter(album => !album.valley), valley]
      : albums;
  // west to east, so the arcs run across the country
  const route = useMemo(() => {
    const stops: Array<Spot> = valley
      ? [...albums.filter(album => !album.valley), valley]
      : [...albums];
    return stops.sort((a, b) => a.lng - b.lng);
  }, [albums, valley]);

  const activeProvince = active
    ? provinceAt(active.lng, active.lat)
    : hoveredProvince;
  // one line only: the place if there is one, otherwise the province
  const coords = (at: { lat: number; lng: number }) =>
    `${at.lat.toFixed(4)}° N, ${at.lng.toFixed(4)}° E`;
  const subtitle = active
    ? `${active.title} // ${coords(active)}`
    : hoveredProvince
      ? `${hoveredProvince} Province • ${coords(provinceCentre(hoveredProvince))}`
      : undefined;

  // first click flies there, a second click opens the photos
  const select = (title: string) => {
    if (title === selectedTitle && title !== VALLEY) {
      router.push(`/${titleToSlug(title)}`);
    } else {
      setSelectedTitle(title);
      setHoveredTitle(undefined);
    }
  };

  const reset = useCallback(() => {
    setSelectedTitle(undefined);
    setHoveredTitle(undefined);
    setResetKey(key => key + 1);
  }, []);

  const frame = (title: string | undefined, text: string, index?: number, count?: number) => {
    const on = selectedTitle === title;
    return (
      <button
        key={text}
        onClick={() => (title ? select(title) : reset())}
        onMouseEnter={() => setHoveredTitle(title)}
        onMouseLeave={() => setHoveredTitle(undefined)}
        aria-pressed={on}
        className={`pointer-events-auto shrink-0 border-b-2 px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-wider transition-colors
          ${on ? 'border-amber-500 bg-amber-500/10 text-amber-500' : 'border-transparent text-ink/60 hover:bg-ink/5 hover:text-ink'}`}
      >
        {index !== undefined && (
          <span className="mr-1.5 opacity-50">
            {String(index + 1).padStart(2, '0')}
          </span>
        )}
        {text}
        {count !== undefined && (
          <span className="ml-1.5 opacity-60">[{count}]</span>
        )}
      </button>
    );
  };

  return (
    <section className="relative h-svh overflow-hidden">
      <div className="absolute inset-0">
        <Canvas flat camera={{ fov: 35, position: [0, 9, 7] }}>
          <ambientLight intensity={theme === 'dark' ? 1.5 : 2} />
          <directionalLight
            position={[-3, 6, 4]}
            intensity={theme === 'dark' ? 1.3 : 1.6}
          />
          {/* warm rim light from behind */}
          <directionalLight
            position={[4, 2, -6]}
            intensity={0.8}
            color="#ffd9a0"
          />
          {districts.map((district, i) => (
            <District
              key={i}
              district={district}
              active={district.province === activeProvince}
              colors={colors}
              onHover={setHoveredProvince}
            />
          ))}
          {visible.map(spot => (
            <PinMarker
              key={spot.title}
              spot={spot}
              cluster={spot.title === VALLEY}
              active={spot.title === active?.title}
              colors={colors}
              onHover={setHoveredTitle}
              onSelect={select}
            />
          ))}
          {route.slice(1).map((spot, i) => (
            <Arc
              key={spot.title}
              from={route[i]}
              to={spot}
              color={colors.accent}
            />
          ))}
          {active && <Rings spot={active} color={colors.accent} />}
          <CameraRig target={selected} resetKey={resetKey} onSplit={setSplit} />
          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={1.2}
            maxDistance={30}
            maxPolarAngle={Math.PI / 2.4}
            minAzimuthAngle={-Math.PI / 4}
            maxAzimuthAngle={Math.PI / 4}
          />
        </Canvas>
      </div>

      {/* The wrappers let clicks and drags through to the map behind */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-page via-page/70 to-transparent pb-4">
        <SiteHeader
          theme={theme}
          onToggleTheme={toggle}
          subtitle={subtitle}
          view="map"
          onReset={reset}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
        {selectedAlbum && (
          <aside className="pointer-events-auto mb-3 ml-auto mr-8 hidden w-64 border border-white/15 bg-[#111317] p-3 text-white shadow-2xl sm:block">
            <div className="mb-2 flex justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-neutral-400">
              <span>
                Slide // {provinceAt(selectedAlbum.lng, selectedAlbum.lat)}
              </span>
              <span className="shrink-0">
                {photoCount(selectedAlbum.photoCount)}
              </span>
            </div>
            <div className="grid aspect-[4/3] w-full place-items-center overflow-hidden border border-white/10 bg-black">
              {selectedAlbum.cover ? (
                <img
                  src={selectedAlbum.cover}
                  alt={selectedAlbum.title}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              ) : (
                <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-600">
                  No frames yet
                </span>
              )}
            </div>
            <p className="mt-3 font-serif text-2xl tracking-tight">
              {selectedAlbum.title}
            </p>
            <Link
              href={`/${titleToSlug(selectedAlbum.title)}`}
              className="font-mono text-[11px] uppercase tracking-wider text-amber-400 hover:text-amber-300"
            >
              Open archive →
            </Link>
          </aside>
        )}

        {/* phones get a slim strip so the map stays visible */}
        {selectedAlbum && (
          <aside className="pointer-events-auto flex items-center gap-3 border-t border-white/15 bg-[#111317] p-2 text-white sm:hidden">
            {selectedAlbum.cover && (
              <img
                src={selectedAlbum.cover}
                alt=""
                className="h-16 w-20 shrink-0 object-cover"
              />
            )}
            <div className="min-w-0 grow">
              <p className="truncate font-serif text-xl">
                {selectedAlbum.title}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-neutral-400">
                {photoCount(selectedAlbum.photoCount)}
              </p>
            </div>
            <Link
              href={`/${titleToSlug(selectedAlbum.title)}`}
              className="shrink-0 px-2 font-mono text-xs uppercase text-amber-400"
            >
              Open →
            </Link>
          </aside>
        )}

        <div className="border-t border-ink/10 bg-page/85 backdrop-blur-md">
          <div className="no-scrollbar pointer-events-auto flex overflow-x-auto whitespace-nowrap border-b border-ink/10 px-3 xl:justify-center">
            {frame(undefined, 'All Nepal')}
            {albums.map((album, i) =>
              frame(album.title, album.title, i, album.photoCount)
            )}
          </div>
          <div className="px-6 py-2.5 sm:px-8">
            <SiteFooter
              hint={
                <span className="font-mono">
                  Drag to orbit •{' '}
                  <span className="sm:hidden">Pinch</span>
                  <span className="max-sm:hidden">Scroll</span> to zoom
                </span>
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default NepalMap;
