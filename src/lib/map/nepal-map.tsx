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
  'Kathmandu Valley': [28, -34],
  Solukhumbu: [-10, 40]
};

/** name tag positions on larger screens before zooming in */
const WIDE_LABELS: Record<string, number[]> = {
  Pokhara: [-52, -10],
  Gorkha: [30, -22],
  Tanahun: [-58, 30],
  Chitwan: [-6, 46]
};

/**
 * The /explore preview: every name is always on, placed by hand so none
 * overlap. Each value is the centre of the name tag, in pixels from its pin.
 */
const PREVIEW_LABELS: Record<'wide' | 'narrow', Record<string, number[]>> = {
  wide: {
    Pokhara: [-60, -34],
    Gorkha: [5, -62],
    Tanahun: [-85, 8],
    Chitwan: [-40, 52],
    'Kathmandu Valley': [32, 100],
    Sindhupalchowk: [60, -68],
    Solukhumbu: [68, 30]
  },
  // phones: the map is small, so the names fan out above and below it
  narrow: {
    Pokhara: [-75, -50],
    Gorkha: [-8, -53],
    Tanahun: [-100, 53],
    Chitwan: [-28, 71],
    'Kathmandu Valley': [-29, 118],
    Sindhupalchowk: [18, -100],
    Solukhumbu: [2, 51]
  }
};

/** where a name tag is anchored on screen, snapped to whole pixels */
const anchorPoint = new THREE.Vector3();
function wholePixels(
  object: THREE.Object3D,
  camera: THREE.Camera,
  size: { width: number; height: number }
) {
  anchorPoint.setFromMatrixPosition(object.matrixWorld).project(camera);
  return [
    Math.round(((anchorPoint.x + 1) * size.width) / 2),
    Math.round(((1 - anchorPoint.y) * size.height) / 2)
  ];
}

const COLORS = {
  dark: {
    land: '#2b2a27',
    side: '#1f1e1c',
    edge: '#57544c',
    active: '#46291f',
    activeEdge: '#D16A4E',
    accent: '#D16A4E'
  },
  light: {
    land: '#E9E4DA',
    side: '#cdc6b8',
    edge: '#a9a294',
    active: '#e2ad9d',
    activeEdge: '#C65338',
    accent: '#C65338'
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
  onHover,
  onPick
}: {
  district: (typeof districts)[number];
  active: boolean;
  colors: Colors;
  onHover: (name?: string) => void;
  onPick: (province: string) => void;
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
      onClick={event => {
        event.stopPropagation();
        // a drag to turn the map is not a click
        if (event.delta < 4) onPick(district.province);
      }}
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
  preview,
  note,
  colors,
  onHover,
  onSelect
}: {
  spot: Spot;
  active: boolean;
  cluster?: boolean;
  /** the small map on /explore has no header or dock to avoid */
  preview?: boolean;
  /** extra words on the name tag */
  note?: string;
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
    if (label.current && !preview) {
      const tag = label.current.getBoundingClientRect();
      const header = document.querySelector('header')!.getBoundingClientRect();
      label.current.style.visibility =
        tag.top < header.bottom + 8 || tag.bottom > innerHeight - 110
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

  const showTag =
    preview || !phone || active || near || spot.title in PHONE_LABELS;
  // in the wide view the central names are pushed apart so they don't crowd
  // the preview's offsets never change with the camera or the pointer
  const [tagX, tagY] = preview
    ? (PREVIEW_LABELS[phone ? 'narrow' : 'wide'][spot.title] ?? [0, -30])
    : near
      ? spot.label
      : ((phone ? PHONE_LABELS : WIDE_LABELS)[spot.title] ?? spot.label);

  const tag = (
    <button
      ref={label}
      onClick={() => onSelect(spot.title)}
      onMouseEnter={enter}
      onMouseLeave={leave}
      style={
        preview ? { left: tagX, top: tagY } : { translate: `${tagX}px ${tagY}px` }
      }
      className={`pointer-events-auto -translate-y-1/2 whitespace-nowrap border bg-[#242321] px-2.5 py-1 font-mono text-xs uppercase tracking-wider text-[#F2EFE7]
        ${preview ? 'absolute w-max -translate-x-1/2' : ''}
        ${active ? 'border-accent' : 'border-white/40'}
        ${showTag ? '' : 'hidden'}`}
    >
      {spot.title}
      {note && (
        <span className={`ml-1.5 text-white/60 ${preview ? '' : 'max-sm:hidden'}`}>
          {note}
        </span>
      )}
    </button>
  );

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
        // in the preview the anchor is the pin head, so a line can reach it
        position-y={preview ? 0.13 : height + 0.07}
        calculatePosition={preview ? wholePixels : undefined}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        {preview ? (
          <div className="relative h-0 w-0">
            <svg
              aria-hidden
              width="1"
              height="1"
              className="absolute left-0 top-0 overflow-visible text-muted"
            >
              <line x2={tagX} y2={tagY} stroke="currentColor" />
            </svg>
            {tag}
          </div>
        ) : (
          tag
        )}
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
  preview,
  onSplit
}: {
  target?: Spot;
  resetKey: number;
  preview?: boolean;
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
        // the framed preview can sit closer, it has no header or dock over it
        preview ? 6.6 : 7.5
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

function NepalMap({
  albums,
  preview: isPreview,
  initialPlace,
  onOpen,
  onBack
}: {
  albums: Array<Album>;
  /** a still map inside the /explore overview; clicking a place calls onOpen */
  preview?: boolean;
  /** slug from ?place= */
  initialPlace?: string | null;
  onOpen?: (title: string) => void;
  onBack?: () => void;
}) {
  const router = useRouter();
  const theme = useTheme();
  const colors = COLORS[theme];

  const [hoveredTitle, setHoveredTitle] = useState<string>();
  // "View on map" in the photo viewer arrives with ?place=pokhara
  const [selectedTitle, setSelectedTitle] = useState<string | undefined>(() =>
    [...albums.map(album => album.title), VALLEY].find(
      title => titleToSlug(title) === initialPlace
    )
  );
  const [hoveredProvince, setHoveredProvince] = useState<string>();
  const [resetKey, setResetKey] = useState(0);
  const [split, setSplit] = useState(false);
  // the how-to line goes away once the map has been moved
  const [touched, setTouched] = useState(false);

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
  const preview = albums.find(album => album.title === active?.title);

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
  const readout = active
    ? `${active.title} // ${coords(active)}`
    : hoveredProvince
      ? `${hoveredProvince} Province • ${coords(provinceCentre(hoveredProvince))}`
      : undefined;

  // first click flies there, a second click opens the photos
  const select = (title: string) => {
    if (isPreview) {
      onOpen?.(title);
    } else if (title === selectedTitle && title !== VALLEY) {
      router.push(`/${titleToSlug(title)}`);
    } else {
      setSelectedTitle(title);
      setHoveredTitle(undefined);
    }
  };

  // clicking the land chooses a place with photos in that province
  const pickProvince = (province: string) => {
    const inside = albums.filter(
      a => provinceAt(a.lng, a.lat) === province && a.photoCount > 0
    );
    const next =
      inside[(inside.findIndex(a => a.title === selectedTitle) + 1) % inside.length];
    if (!next) return;
    if (isPreview) onOpen?.(next.title);
    else setSelectedTitle(next.title);
  };

  // keep the chosen place in view in the sideways-scrolling strip
  useEffect(() => {
    const chip = document.querySelector<HTMLElement>('[data-strip] [aria-pressed="true"]');
    const strip = chip?.parentElement;
    if (!chip || !strip) return;
    strip.scrollTo({
      left: chip.offsetLeft - (strip.clientWidth - chip.clientWidth) / 2,
      behavior: 'smooth'
    });
  }, [selectedTitle]);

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
        className={`pointer-events-auto shrink-0 border-b-2 min-h-[44px] px-3.5 py-2 font-mono text-xs md:text-[13px] uppercase tracking-wider transition-colors
          ${on ? 'border-accent bg-accent/10 text-accent' : 'border-transparent text-ink hover:bg-ink/5'}`}
      >
        {index !== undefined && (
          <span className="mr-1.5 text-muted">
            {String(index + 1).padStart(2, '0')}
          </span>
        )}
        {text}
        {count !== undefined && (
          <span className="ml-1.5 text-muted">[{count}]</span>
        )}
      </button>
    );
  };

  return (
    <section
      className={`relative overflow-hidden ${
        // the still map must not swallow page scrolling on touch screens
        isPreview ? 'h-full [&_*]:!touch-pan-y' : 'h-svh'
      }`}
    >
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
              onPick={pickProvince}
            />
          ))}
          {visible.map(spot => (
            <PinMarker
              key={spot.title}
              spot={spot}
              cluster={spot.title === VALLEY}
              note={
                spot.title === VALLEY
                  ? `· ${albums.filter(a => a.valley).length} places`
                  : undefined
              }
              active={spot.title === active?.title}
              colors={colors}
              preview={isPreview}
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
          <CameraRig target={selected} resetKey={resetKey} preview={isPreview} onSplit={setSplit} />
          <OrbitControls
            makeDefault
            enabled={!isPreview}
            onStart={() => setTouched(true)}
            enablePan={false}
            minDistance={1.2}
            maxDistance={30}
            maxPolarAngle={Math.PI / 2.4}
            minAzimuthAngle={-Math.PI / 4}
            maxAzimuthAngle={Math.PI / 4}
          />
        </Canvas>
      </div>

      {!isPreview && (
        <>
      {/* The wrappers let clicks and drags through to the map behind */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 [&>header]:bg-page/[0.97]">
        <SiteHeader />
        <div className="flex flex-wrap justify-end gap-2 px-5 pt-3 md:px-10">
          {onBack && (
            <button
              onClick={onBack}
              className="pointer-events-auto border border-line bg-surface px-3.5 py-2 font-mono text-xs uppercase tracking-widest hover:border-accent"
            >
              ← Back to overview
            </button>
          )}
          <button
            onClick={reset}
            className="pointer-events-auto border border-line bg-surface px-3.5 py-2 font-mono text-xs uppercase tracking-widest hover:border-accent"
          >
            ⟲ Reset view
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
        {preview && (
          <Link
            href={`/${titleToSlug(preview.title)}`}
            className="pointer-events-auto mb-3 ml-auto mr-8 block w-60 border border-line bg-surface p-3 shadow-xl hover:border-accent max-sm:hidden"
          >
            <div className="mb-2 flex justify-between gap-2 font-mono text-xs md:text-sm uppercase tracking-widest text-muted">
              <span>{provinceAt(preview.lng, preview.lat)}</span>
              <span className="shrink-0">
                {photoCount(preview.photoCount)}
              </span>
            </div>
            {preview.previews.length > 0 ? (
              <div className="grid grid-cols-2 gap-1">
                {preview.previews.map(src => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className="aspect-square w-full bg-page object-cover"
                  />
                ))}
              </div>
            ) : (
              <p className="bg-page py-8 text-center font-mono text-xs uppercase tracking-widest text-muted">
                No frames yet
              </p>
            )}
            <p className="mt-3 font-serif text-xl tracking-tight md:text-2xl">
              {preview.title}
            </p>
            <span className="font-mono text-xs uppercase tracking-wider text-accent md:text-sm">
              Open district →
            </span>
          </Link>
        )}

        {/* phones get a slim strip so the map stays visible */}
        {selectedAlbum && (
          <Link
            href={`/${titleToSlug(selectedAlbum.title)}`}
            className="sheet-up pointer-events-auto flex items-center gap-3 border-t border-line bg-surface/[0.97] p-2 sm:hidden"
          >
            {selectedAlbum.cover && (
              <img
                src={selectedAlbum.cover}
                alt=""
                className="h-16 w-20 shrink-0 object-contain"
              />
            )}
            <span className="min-w-0 grow">
              <span className="block truncate font-serif text-xl">
                {selectedAlbum.title}
              </span>
              <span className="block font-mono text-xs uppercase tracking-widest text-muted">
                {photoCount(selectedAlbum.photoCount)}
              </span>
            </span>
            <span className="shrink-0 px-2 font-mono text-xs uppercase text-accent">
              Open →
            </span>
          </Link>
        )}

        {/* slightly see-through: a solid bar made the map lose its top strip in testing */}
        <div className="bg-surface/[0.97]">
          <div data-strip className="no-scrollbar relative pointer-events-auto flex touch-pan-x overflow-x-auto whitespace-nowrap px-3 [justify-content:safe_center]">
            {frame(undefined, 'All Nepal')}
            {albums.map((album, i) =>
              frame(album.title, album.title, i, album.photoCount)
            )}
          </div>
          <div className="px-6 pb-5 pt-3 sm:px-8">
            <SiteFooter
              hint={
                <span className="font-mono text-ink">
                  {readout ?? (
                    <span
                      className={`transition-opacity duration-700 ${touched ? 'opacity-0' : ''}`}
                    >
                      Drag to orbit •{' '}
                      <span className="sm:hidden">Pinch</span>
                      <span className="max-sm:hidden">Scroll</span> to zoom
                    </span>
                  )}
                </span>
              }
            />
          </div>
        </div>
      </div>
        </>
      )}
    </section>
  );
}

export default NepalMap;
