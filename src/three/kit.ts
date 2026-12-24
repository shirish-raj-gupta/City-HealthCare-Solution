import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
type P2 = [number, number];

const paint = (color: string, roughness = 0.45, extra: T.MeshPhysicalMaterialParameters = {}) =>
  new T.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.25, clearcoatRoughness: 0.45, ...extra });

const clear = (color: string, opacity: number) =>
  paint(color, 0.08, { transparent: true, opacity, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05 });

/** One shared palette, so every machine is in the shop's colours. */
export const M = {
  shell: paint('#F3F5FB'),
  shade: paint('#CBD4E8'),
  white: paint('#FFFFFF', 0.75, { clearcoat: 0 }),
  blue: paint('#0B5CD6'),
  sky: paint('#4FA6F0'),
  ice: paint('#B9D9FA'),
  navy: paint('#12296B'),
  ink: paint('#1B2138', 0.6, { clearcoat: 0.12 }),
  plum: paint('#6B1070'),
  orchid: paint('#C994CF'),
  red: paint('#D21F29'),
  green: paint('#22A269'),
  yellow: paint('#FFC53A'),
  steel: paint('#BFC9DC', 0.24, { metalness: 0.8 }),
  cloth: paint('#1C52C4', 0.92, { clearcoat: 0 }),
  linen: paint('#F7F4EF', 0.95, { clearcoat: 0 }),
  blanket: paint('#7A1C80', 0.95, { clearcoat: 0 }),
  wood: paint('#DDB083', 0.7, { clearcoat: 0.1 }),
  leaf: paint('#3E9B6B', 0.7, { clearcoat: 0 }),
  skin: paint('#C68A62', 0.6, { clearcoat: 0.1 }),
  fair: paint('#DDAA80', 0.6, { clearcoat: 0.1 }),
  brown: paint('#A66C46', 0.6, { clearcoat: 0.1 }),
  dark: paint('#8A5636', 0.6, { clearcoat: 0.1 }),
  hair: paint('#23202F', 0.55),
  silver: paint('#D9DDE6', 0.7),
  glass: clear('#D4E6FF', 0.34),
  tube: clear('#E6F1FF', 0.16),
  water: clear('#5DB6FF', 0.6),
  blood: paint('#B3121C', 0.25),
  window: paint('#17295E', 0.1, { clearcoat: 1, clearcoatRoughness: 0.04 }),
  lamp: paint('#FFF1C9', 0.3, { emissive: '#FFE6A0', emissiveIntensity: 0.8 }),
  beaconBlue: paint('#1F6BFF', 0.2, { emissive: '#1F6BFF', emissiveIntensity: 0.55 }),
  beaconRed: paint('#F0232E', 0.2, { emissive: '#F0232E', emissiveIntensity: 0.55 }),
  wall: paint('#EEF2FE', 0.95, { clearcoat: 0, emissive: '#DDE7FF', emissiveIntensity: 0.12 }),
  wallSide: paint('#E9EFFE', 0.95, { clearcoat: 0, emissive: '#DDE7FF', emissiveIntensity: 0.3 }),
  rug: paint('#8E3B96', 0.98, { clearcoat: 0 }),
};

export const v = (p: V3) => new T.Vector3(...p);

function put<O extends T.Object3D>(o: O, at?: V3, rot?: V3, scale?: V3 | number): O {
  if (at) o.position.set(...at);
  if (rot) o.rotation.set(...rot);
  if (typeof scale === 'number') o.scale.setScalar(scale);
  else if (scale) o.scale.set(...scale);
  return o;
}

export function mesh(geo: T.BufferGeometry, m: T.Material, at?: V3, rot?: V3, scale?: V3 | number) {
  const o = new T.Mesh(geo, m);
  o.castShadow = !m.transparent;
  o.receiveShadow = !m.transparent;
  return put(o, at, rot, scale);
}

export const G = (...kids: T.Object3D[]) => {
  const g = new T.Group();
  if (kids.length) g.add(...kids);
  return g;
};

export const move = <O extends T.Object3D>(o: O, at?: V3, rot?: V3, scale?: V3 | number) => put(o, at, rot, scale);

export const box = (w: number, h: number, d: number, r: number, m: T.Material, at?: V3, rot?: V3) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, at, rot);

export const cyl = (r: number, h: number, m: T.Material, at?: V3, rot?: V3, topR = r) =>
  mesh(new T.CylinderGeometry(topR, r, h, 40), m, at, rot);

export const ball = (r: number, m: T.Material, at?: V3, scale?: V3) => mesh(new T.SphereGeometry(r, 40, 28), m, at, undefined, scale);

export const pill = (r: number, len: number, m: T.Material, at?: V3, rot?: V3) => mesh(new T.CapsuleGeometry(r, len, 10, 24), m, at, rot);

export const ring = (R: number, r: number, m: T.Material, at?: V3, rot?: V3, arc = Math.PI * 2) =>
  mesh(new T.TorusGeometry(R, r, 14, 64, arc), m, at, rot);

/** Straight rod between two points. */
export function bar(a: V3, b: V3, r: number, m: T.Material) {
  const d = v(b).sub(v(a));
  const o = mesh(new T.CylinderGeometry(r, r, d.length(), 16), m);
  o.position.copy(v(a)).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return o;
}

const curve = (pts: V3[], closed = false) => new T.CatmullRomCurve3(pts.map(v), closed, 'catmullrom', 0.5);

export const pipe = (pts: V3[], r: number, m: T.Material, closed = false) =>
  mesh(new T.TubeGeometry(curve(pts, closed), pts.length * 14, r, 12, closed), m);

/** Corrugated breathing hose: a tube whose radius ripples along its length. */
export function hose(pts: V3[], r: number, m: T.Material) {
  const c = curve(pts);
  const seg = Math.round(c.getLength() / (r * 0.28));
  const geo = new T.TubeGeometry(c, seg, r, 14, false);
  const pos = geo.attributes.position as T.BufferAttribute;
  const p = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const mid = c.getPointAt(i / seg);
    const k = i % 4 < 2 ? 1.12 : 0.9;
    for (let j = 0; j <= 14; j++) {
      const n = i * 15 + j;
      p.fromBufferAttribute(pos, n).sub(mid).multiplyScalar(k).add(mid);
      pos.setXYZ(n, p.x, p.y, p.z);
    }
  }
  geo.computeVertexNormals();
  return mesh(geo, m);
}

export const lathe = (profile: P2[], m: T.Material, at?: V3, rot?: V3, scale?: V3) =>
  mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48), m, at, rot, scale);

/** Closed outline with rounded corners. */
export function poly(pts: P2[], r: number) {
  const s = new T.Shape();
  const n = pts.length;
  pts.forEach((p, i) => {
    const cut = (q: P2): P2 => {
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const l = Math.hypot(dx, dy);
      const k = Math.min(r, l / 2) / l;
      return [p[0] + dx * k, p[1] + dy * k];
    };
    const a = cut(pts[(i + n - 1) % n]!);
    const b = cut(pts[(i + 1) % n]!);
    if (i === 0) s.moveTo(...a);
    else s.lineTo(...a);
    s.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  });
  s.closePath();
  return s;
}

export const rect = (w: number, h: number, r: number, cx = 0, cy = 0) =>
  poly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], r);

/** Outline pushed out to a thickness, centred on its own middle, with softened edges. */
export function slab(shape: T.Shape, depth: number, m: T.Material, at?: V3, rot?: V3, bevel = 0.012) {
  const b = Math.min(bevel, depth / 2.2);
  const geo = new T.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 20 });
  geo.translate(0, 0, -(depth - b * 2) / 2);
  return mesh(geo, m, at, rot);
}

/** A bent sheet (mattress, blanket): a side-view line given thickness, pushed across the width. */
export function ribbon(line: P2[], thick: number, width: number, m: T.Material, bevel = 0.025) {
  const c = new T.CatmullRomCurve3(line.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'catmullrom', 0.35);
  const N = 48;
  const top: T.Vector2[] = [];
  const low: T.Vector2[] = [];
  for (let i = 0; i <= N; i++) {
    const p = c.getPointAt(i / N);
    const t = c.getTangentAt(i / N);
    top.push(new T.Vector2(p.x - t.y * thick * 0.5, p.y + t.x * thick * 0.5));
    low.push(new T.Vector2(p.x + t.y * thick * 0.5, p.y - t.x * thick * 0.5));
  }
  return slab(new T.Shape([...top, ...low.reverse()]), width, m, undefined, undefined, bevel);
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasTexture(w: number, h: number, draw: Draw) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!, w, h);
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A lit display. Unlit material, so readings stay readable from any side. `part` is how much of the width carries a moving trace. */
export interface Sweep { draw: Draw; map: T.CanvasTexture; part: number }

export function screen(w: number, h: number, draw: Draw, at?: V3, rot?: V3, part?: number) {
  const px = 1100;
  const map = canvasTexture(Math.round(w * px * 2), Math.round(h * px * 2), draw);
  const o = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }), at, rot);
  o.castShadow = false;
  if (part) o.userData.sweep = { draw, map, part } satisfies Sweep;
  return o;
}

/** Printed graphic with see-through background. `curveR` wraps it round a cylinder. */
export function decal(w: number, h: number, draw: Draw, at?: V3, rot?: V3, curveR?: number) {
  const map = canvasTexture(512, Math.round((512 * h) / w), draw);
  const a = curveR ? w / curveR : 0;
  const geo = curveR ? new T.CylinderGeometry(curveR, curveR, h, 32, 1, true, -a / 2, a) : new T.PlaneGeometry(w, h);
  const o = mesh(geo, new T.MeshPhysicalMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), at, rot);
  o.castShadow = false;
  o.receiveShadow = true;
  return o;
}

export function plus(size: number, depth: number, m: T.Material, at?: V3, rot?: V3) {
  const a = size / 2;
  const t = size * 0.17;
  const s = poly([[-t, -a], [t, -a], [t, -t], [a, -t], [a, t], [t, t], [t, a], [-t, a], [-t, t], [-a, t], [-a, -t], [-t, -t]], size * 0.05);
  return slab(s, depth, m, at, rot, Math.min(depth / 3, size * 0.03));
}

/** Swivel wheel standing on the floor at x, z. */
export function caster(r: number, x: number, z: number, top = r * 2.4) {
  const flat: V3 = [Math.PI / 2, 0, 0];
  return G(
    cyl(r, r * 0.55, M.ink, [x, r, z], flat),
    cyl(r * 0.52, r * 0.62, M.shade, [x, r, z], flat),
    box(r * 0.7, Math.max(top - r * 1.2, 0.01), r * 0.7, r * 0.2, M.steel, [x, (top + r * 1.2) / 2 + r * 0.2, z]),
  );
}

export const FONT = '"Anek Latin Variable", sans-serif';

/** One heartbeat, 0..1 in, -0.3..1 out. Shared by machine screens and the app's progress line. */
export function beat(t: number) {
  const g = (c: number, s: number, a: number) => a * Math.exp(-(((t - c) / s) ** 2));
  return g(0.2, 0.035, 0.14) + g(0.345, 0.012, -0.16) + g(0.38, 0.014, 1) + g(0.415, 0.014, -0.3) + g(0.6, 0.05, 0.24);
}

export function trace(g: CanvasRenderingContext2D, x: number, y: number, w: number, amp: number, color: string, f: (t: number) => number, cycles: number, lw: number) {
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i <= 260; i++) {
    const t = i / 260;
    g.lineTo(x + t * w, y - f((t * cycles) % 1) * amp);
  }
  g.stroke();
}

export const vitals: Draw = (g, w, h) => {
  g.fillStyle = '#041027';
  g.fillRect(0, 0, w, h);
  const lw = h * 0.018;
  trace(g, w * 0.04, h * 0.32, w * 0.6, h * 0.2, '#4BE38A', beat, 4, lw);
  trace(g, w * 0.04, h * 0.6, w * 0.6, h * 0.1, '#4FD3FF', (t) => Math.sin(t * Math.PI) ** 3 + 0.3 * Math.max(0, Math.sin(t * 9 - 4)), 4, lw);
  trace(g, w * 0.04, h * 0.88, w * 0.6, h * 0.07, '#FFD447', (t) => Math.sin(t * Math.PI * 2) * 0.7, 2, lw);
  g.textAlign = 'right';
  const n = (s: string, y: number, c: string, k = 0.27) => {
    g.fillStyle = c;
    g.font = `800 ${h * k}px ${FONT}`;
    g.fillText(s, w * 0.96, y);
  };
  n('72', h * 0.3, '#4BE38A');
  n('98', h * 0.6, '#4FD3FF');
  n('18', h * 0.9, '#FFD447');
};

/** The shop's mark: red cross inside a blue and a plum crescent. Drawn on a 640 square. */
export const mark: Draw = (g, w, h) => {
  g.save();
  g.scale(w / 640, h / 640);
  g.translate(10, -230);
  g.fillStyle = '#0556C9';
  g.fill(new Path2D('M62 364A300 300 0 1 1 62 736 273 273 0 1 0 62 364Z'));
  g.fillStyle = '#530457';
  g.fill(new Path2D('M447 413A226 226 0 1 0 447 675 197 197 0 1 1 447 413Z'));
  g.fillStyle = '#C3141B';
  g.beginPath();
  g.roundRect(256, 410, 88, 262, 12);
  g.roundRect(163, 497, 274, 83, 12);
  g.fill();
  g.restore();
};
