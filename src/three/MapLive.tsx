import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { AREAS, NODES, RIVER, ROADS, TAJ, along, route, smooth } from '../data/agra';
import type { Node } from '../data/agra';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { BOX, FlatMap, paint } from '../ui/Map';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { G, M, ball, box, canvasTexture, cyl, move, plus, poly, slab } from './kit';
import { calm, stage } from './stage';
import { ambulance, shop, truck } from './things';

type P = readonly [number, number];

const house = () => G(box(0.9, 0.62, 0.8, 0.04, M.shell, [0, 0.31, 0]), slab(poly([[-0.58, 0.6], [0.58, 0.6], [0, 1.04]], 0.05), 0.96, M.plum), box(0.22, 0.36, 0.04, 0.02, M.blue, [0, 0.18, 0.41]));
const hospital = () => G(box(1.3, 1.05, 0.9, 0.04, M.shell, [0, 0.53, 0]), box(0.6, 1.4, 0.94, 0.04, M.ice, [0, 0.7, 0]), plus(0.42, 0.06, M.red, [0, 1.08, 0.49]), box(1.36, 0.08, 0.96, 0.02, M.blue, [0, 0.06, 0]));
const taj = () => {
  const g = G(box(1.5, 0.1, 1.5, 0.02, M.white, [0, 0.05, 0]), box(0.76, 0.5, 0.76, 0.06, M.white, [0, 0.35, 0]), ball(0.28, M.white, [0, 0.76, 0], [1, 1.12, 1]), cyl(0.012, 0.2, M.yellow, [0, 1.12, 0]));
  for (const x of [-0.66, 0.66]) for (const z of [-0.66, 0.66]) g.add(cyl(0.045, 0.78, M.white, [x, 0.45, z], undefined, 0.035), ball(0.06, M.white, [x, 0.87, z]));
  return g;
};

const far = (p: P, line: readonly P[]) => {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t));
  }
  return best;
};

const LOT = 0.21;

/** Homes in rows along both sides of every road, with a tree here and there. Nothing stands on a road, in the river or in the van's way. */
function city(way: P[]) {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const homes: { x: number; z: number; w: number; d: number; h: number; r: number; c: number }[] = [];
  const trees: { x: number; z: number; k: number }[] = [];
  const river = smooth(RIVER);
  const roads = ROADS.map(([a, b]) => [NODES[a], NODES[b]] as const);
  const taken = new Map<string, P[]>();
  const cell = (x: number, z: number) => `${Math.floor(x / LOT)},${Math.floor(z / LOT)}`;
  const clear = (x: number, z: number) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of taken.get(cell(x + i * LOT, z + j * LOT)) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < LOT * 0.93) return false;
    return true;
  };
  for (const [a, b] of roads) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const r = Math.atan2(-uz, ux);
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      const off = side * (0.19 + row * (LOT + 0.02));
      for (let d = LOT / 2; d < l; d += LOT) {
        const [x, z] = [a[0] + ux * d - uz * off, a[1] + uz * d + ux * off];
        const gap = rnd();
        if (gap < 0.05 + row * 0.13 || far([x, z], river) < 0.4 || far([x, z], way) < 0.25 || Math.hypot(x - TAJ[0], z - TAJ[1]) < 0.62 || roads.some((o) => far([x, z], o) < 0.15) || !clear(x, z)) continue;
        const k = cell(x, z);
        taken.set(k, [...(taken.get(k) ?? []), [x, z]]);
        if (rnd() < 0.12 + row * 0.06) trees.push({ x, z, k: 0.045 + rnd() * 0.03 });
        else homes.push({ x, z, w: 0.13 + rnd() * 0.035, d: 0.12 + rnd() * 0.04, h: 0.07 + rnd() ** 3 * 0.17, r, c: Math.floor(rnd() * 6) });
      }
    }
  }
  const tint = ['#ffffff', '#ffffff', '#e9effd', '#d3dffa', '#eadff0', '#fbeedd'].map((c) => new T.Color(c));
  const up = new T.Vector3(0, 1, 0);
  const m = new T.Matrix4();
  const q = new T.Quaternion();
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.9 }), homes.length);
  homes.forEach((b, i) => {
    m.compose(new T.Vector3(b.x, 0, b.z), q.setFromAxisAngle(up, b.r), new T.Vector3(b.w, b.h, b.d));
    blocks.setMatrixAt(i, m);
    blocks.setColorAt(i, tint[b.c]!);
  });
  const green = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1).translate(0, 0.9, 0), new T.MeshStandardMaterial({ color: '#7cbf97', roughness: 1 }), trees.length);
  trees.forEach((t, i) => green.setMatrixAt(i, m.compose(new T.Vector3(t.x, 0, t.z), q.identity(), new T.Vector3(t.k, t.k * 1.25, t.k))));
  for (const o of [blocks, green]) o.castShadow = o.receiveShadow = true;
  return [blocks, green];
}

/** Flat strip that follows a path a little above the ground. */
function strip(path: P[], wide: number, color: string, y: number) {
  const v: number[] = [];
  const idx: number[] = [];
  path.forEach((p, i) => {
    const [a, b] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [(-(b[1] - a[1]) / l) * wide * 0.5, ((b[0] - a[0]) / l) * wide * 0.5];
    v.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  return new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
}

const PLACES: { name: T2; at: P; y?: number }[] = [
  { name: ['Taj Mahal', 'ताजमहल'], at: TAJ, y: 0.62 },
  ...Object.values(AREAS).map((a) => ({ name: [a[0], a[1]] as T2, at: NODES[a[2]] as P })),
  { name: ['Yamuna', 'यमुना'], at: [3.85, -3.2] },
];

export interface Ride { from: Node; to: Node; van: 'ambulance' | 'truck'; start: 'shop' | 'hospital' | 'home'; end: 'hospital' | 'home' | 'shop'; names: [string, string] }

/** The van on its way through Agra, seen from a kite above it. `at` is read every frame. */
export default function MapLive({ ride, at, className = '', label }: { ride: Ride; at: () => number; className?: string; label: string }) {
  const L = useL();
  const host = useRef<HTMLDivElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const read = useRef(at);
  read.current = at;
  const [failed, setFailed] = useState(false);
  const { from, to, van, start, end } = ride;

  useEffect(() => {
    const el = host.current!;
    const scene = new T.Scene();
    scene.background = new T.Color('#c9d9f7');
    scene.fog = new T.Fog('#c9d9f7', 7, 17);
    const cam = new T.PerspectiveCamera(34, 1, 0.05, 40);
    const way = smooth(route(from, to), 4);
    const color = van === 'ambulance' ? '#c3141b' : '#0556c9';

    const S = 138;
    const map = canvasTexture(Math.round(BOX.w * S), Math.round(BOX.h * S), (g) => {
      g.setTransform(S, 0, 0, S, -BOX.x * S, -BOX.z * S);
      paint(g);
    });
    const land = new T.Mesh(new T.PlaneGeometry(BOX.w, BOX.h).rotateX(-Math.PI / 2).translate(BOX.x + BOX.w / 2, 0, BOX.z + BOX.h / 2), new T.MeshStandardMaterial({ map, roughness: 1 }));
    land.receiveShadow = true;
    const beyond = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(0, -0.01, 0), new T.MeshStandardMaterial({ color: '#dfe7f8', roughness: 1 }));

    const model = { home: house, shop, hospital };
    const ends = ([start, end] as const).map((k, i) => {
      const n = NODES[i ? to : from];
      const o = move(model[k](), [n[0], 0, n[1]], [0, 0.5, 0], k === 'shop' ? 0.17 : 0.36);
      const l = i ? way[way.length - 2]! : way[1]!;
      const d = Math.hypot(n[0] - l[0], n[1] - l[1]) || 1;
      o.position.x += ((n[0] - l[0]) / d) * 0.24;
      o.position.z += ((n[1] - l[1]) / d) * 0.24;
      return o;
    });
    const car = van === 'ambulance' ? ambulance() : truck();
    const road = strip(way, 0.12, color, 0.012);
    const past = strip(way, 0.12, '#9fb0dc', 0.016);
    const ring = new T.Mesh(new T.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    const segs = (past.geometry.index!.count / 6) | 0;
    scene.add(land, beyond, ...city(way), move(taj(), [TAJ[0], 0, TAJ[1]], undefined, 0.5), ...ends, road, past, ring, car);

    const sun = new T.DirectionalLight('#fff4e2', 2.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
    scene.add(sun, sun.target, new T.HemisphereLight('#eaf1ff', '#b8c6e8', 1.5));

    let around = 0.55;
    let held = 0;
    const eye = new T.Vector3();
    const look = new T.Vector3();
    const p = new T.Vector3();
    let dir: number | undefined;
    let lit = true;
    let sizes: [number, number][] = [];

    let set: ReturnType<typeof stage>;
    try {
      set = stage(
        el,
        (now, dt) => {
          const f = read.current();
          const here = along(way, f);
          const goal = way[way.length - 1]!;
          dir ??= here.dir;
          dir += Math.atan2(Math.sin(here.dir - dir), Math.cos(here.dir - dir)) * Math.min(1, dt * 6);
          car.position.set(here.at[0], 0.016, here.at[1]);
          car.rotation.y = dir;
          ring.position.set(here.at[0], 0.02, here.at[1]);
          past.geometry.setDrawRange(0, Math.max(0, Math.round(f * segs)) * 6);
          const gap = Math.hypot(goal[0] - here.at[0], goal[1] - here.at[1]);
          if (!held && !calm()) around += dt * 0.035;
          const out = Math.min(8.5, 2.1 + gap * 1.35) * Math.max(1, 0.86 / cam.aspect);
          // The van keeps about the same size on the screen however far the camera is.
          const big = Math.max(0.085, Math.min(0.26, out * 0.031));
          car.scale.setScalar(big);
          const wave = calm() ? 0.35 : (now % 1900) / 1900;
          ring.scale.setScalar(big * (1.7 + wave * 2));
          ring.material.opacity = 0.75 * (1 - wave);
          p.set(here.at[0] * 0.6 + goal[0] * 0.4, 0, here.at[1] * 0.6 + goal[1] * 0.4);
          const k = lit ? 1 : Math.min(1, dt * 2.2);
          look.lerp(p, k);
          p.set(look.x + Math.sin(around) * out * 0.74, out * 0.72, look.z + Math.cos(around) * out * 0.74);
          eye.lerp(p, k);
          lit = false;
          cam.position.copy(eye);
          cam.lookAt(look);
          sun.target.position.copy(look);
          sun.position.set(look.x - 2.6, 5, look.z + 2.2);
          if (van === 'ambulance') {
            const flip = Math.floor(now / 260) % 2 === 0;
            M.beaconBlue.emissiveIntensity = flip ? 2.4 : 0.3;
            M.beaconRed.emissiveIntensity = flip ? 0.3 : 2.4;
          }
          set.renderer.render(scene, cam);
          const [w, h] = [el.clientWidth, el.clientHeight];
          const kept: [number, number, number, number][] = [];
          const spot = (x: number, y: number, z: number) => {
            p.set(x, y, z).project(cam);
            return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h] as const;
          };
          const [cx, cy] = spot(here.at[0], 0.1, here.at[1]);
          kept.push([cx - 44, cy - 34, cx + 44, cy + 34]);
          ends.forEach((o, i) => {
            const d = pins.current[i];
            if (!d) return;
            const [dw, dh] = [d.offsetWidth, d.offsetHeight];
            const at = spot(o.position.x, 0.42, o.position.z);
            const x = Math.min(w - dw / 2 - 8, Math.max(dw / 2 + 8, at[0]));
            d.style.transform = `translate(${x}px, ${at[1]}px) translate(-50%, -100%)`;
            kept.push([x - dw / 2, at[1] - dh, x + dw / 2, at[1]]);
          });
          if (!sizes.length) sizes = words.current.map((d) => [d?.offsetWidth ?? 0, d?.offsetHeight ?? 0]);
          PLACES.forEach((q, i) => {
            const d = words.current[i];
            if (!d) return;
            const [x, y] = spot(q.at[0], q.y ?? 0.16, q.at[1]);
            const [dw, dh] = sizes[i]!;
            const me: [number, number, number, number] = [x - dw / 2, y - dh, x + dw / 2, y];
            const show = p.z < 1 && Math.hypot(q.at[0] - eye.x, q.at[1] - eye.z) < 11 && me[0] > 4 && me[2] < w - 4 && me[1] > 60 && me[3] < h - 30 && !kept.some((k) => me[0] < k[2] + 6 && me[2] > k[0] - 6 && me[1] < k[3] + 3 && me[3] > k[1] - 3);
            d.style.opacity = show ? '1' : '0';
            d.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
            if (show) kept.push(me);
          });
        },
        (w, h) => {
          cam.aspect = w / h;
          cam.updateProjectionMatrix();
          sizes = [];
        },
      );
    } catch {
      setFailed(true);
      return;
    }
    let px = 0;
    const down = (e: PointerEvent) => { held = 1; px = e.clientX; el.setPointerCapture(e.pointerId); };
    const drag = (e: PointerEvent) => { if (held) { around -= (e.clientX - px) * 0.008; px = e.clientX; } };
    const up = () => { held = 0; };
    const off = new AbortController();
    const { signal } = off;
    el.addEventListener('pointerdown', down, { signal });
    el.addEventListener('pointermove', drag, { signal });
    el.addEventListener('pointerup', up, { signal });
    el.addEventListener('pointercancel', up, { signal });
    return () => {
      off.abort();
      set.stop(scene);
    };
  }, [from, to, van, start, end]);

  if (failed) {
    const here = along(smooth(route(from, to)), at()).at;
    return <FlatMap className={`${className} !aspect-auto`} label={label} ways={[{ from, to, color: van === 'ambulance' ? '#c3141b' : '#0556c9' }]} markers={[{ at: here, el: <span className="grid size-10 place-items-center rounded-full bg-navy text-white"><Icon i={van as IconName} size={22} /></span> }]} />;
  }
  return (
    <div className={`overflow-hidden bg-[#c9d9f7] ${className}`} role="img" aria-label={label} data-wide>
      <div ref={host} className="absolute inset-0 touch-pan-y" />
      {PLACES.map((q, i) => (
        <span key={q.name[0]} ref={(d) => void (words.current[i] = d)} className="pointer-events-none absolute top-0 left-0 text-[0.8125rem] leading-tight font-bold whitespace-nowrap text-navy opacity-0 transition-opacity duration-300 [paint-order:stroke] [-webkit-text-stroke:4px_rgb(236_242_255/0.92)]">{L(...q.name)}</span>
      ))}
      {ride.names.map((n, i) => (
        <div key={i} ref={(d) => void (pins.current[i] = d)} className="pointer-events-none absolute top-0 left-0 flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[0.875rem] leading-tight font-bold whitespace-nowrap shadow-float">
          <Icon i={[start, end][i] === 'shop' ? 'shop' : [start, end][i] === 'hospital' ? 'hospital' : 'home'} size={16} className={i ? 'text-red' : 'text-blue'} />
          {n}
        </div>
      ))}
      <span className="sr-only">{L('Moving map', 'चलता नक्शा')}</span>
    </div>
  );
}
