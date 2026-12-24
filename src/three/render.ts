/* Developer tool, not part of the app: opened by render.html, driven by scripts/render_icons.py.
   Averages many frames with moving lights, which gives soft shadows no phone could draw live. */
import '@fontsource-variable/anek-latin/standard.css';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as machines from './machines';
import * as things from './things';
import { ROOM_ITEMS, roomItem, roomShell } from './room';
import type { RoomItem } from './room';

const { bed, concentrator, bipap, wheelchair, monitor, suction, pump, cylinder, ventilator, nebulizer, anesthesia } = machines;
const { nurse, attendant, elder, ambulance, truck, physio, sample, medicines, icu, pay, papers, calendar, clean, sticker, bell, shop, CREW } = things;

const ICONS: Record<string, () => T.Object3D> = {
  bed, concentrator, bipap, wheelchair, monitor, suction, pump, cylinder, ventilator, nebulizer, anesthesia,
  nurse, attendant, elder, physio, sample, medicines, icu, ambulance, truck, pay, papers, calendar, clean, sticker, bell, shop,
  ...CREW,
};

/** Best side of each object, as a turn in radians. Everything else uses the shared default. */
const TURN: Record<string, number> = { bed: 0.62, icu: 0.62, wheelchair: 0.72, ambulance: 0.66, truck: 0.66, nurse: 0.32, attendant: -0.32, elder: 0.32, pay: 0.4, papers: 0.35, calendar: 0.45, clean: 0.4, sticker: 0.35, shop: 0.5, ...Object.fromEntries(Object.keys(CREW).map((id, i) => [id, i % 2 ? 0.32 : -0.32])) };

const renderer = new T.WebGLRenderer({ alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const env = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const fract = (x: number) => x - Math.floor(x);

function neutral(c: number[]) {
  const start = 0.76;
  const x = Math.min(c[0]!, c[1]!, c[2]!);
  const off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const o = c.map((n) => n - off);
  const peak = Math.max(...o);
  if (peak < start) return o;
  const d = 1 - start;
  const np = 1 - (d * d) / (peak + d - start);
  const g = 1 - 1 / (0.15 * (peak - np) + 1);
  return o.map((n) => (n * np) / peak * (1 - g) + np * g);
}
const srgb = (n: number) => 255 * (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055);

/** Busts are cropped by the card they sit in, so they throw no shadow. */
const BUST = new Set(['nurse', 'attendant', 'elder', ...Object.keys(CREW)]);

interface Shot { floor?: boolean; w: number; h: number; samples: number; turn: number; pitch: number; pad: number; fov: number; frame?: T.Object3D; walls?: T.Object3D }

function shoot(subject: T.Object3D, { w, h, samples, turn, pitch, pad, fov, frame = subject, walls, floor = true }: Shot) {
  const scene = new T.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.42;
  scene.add(subject);
  const bounds = new T.Box3().setFromObject(frame);
  const mid = bounds.getCenter(new T.Vector3());
  const R = bounds.getSize(new T.Vector3()).length() / 2;
  const own = new T.Box3().setFromObject(subject);
  const ownMid = own.getCenter(new T.Vector3());
  const ownR = own.getSize(new T.Vector3()).length() / 2;

  const catcher = new T.ShadowMaterial({ color: '#0A1B52', opacity: 0.62 });
  // Fade the shadow out before it meets the edge of the picture.
  catcher.onBeforeCompile = (s) => {
    s.uniforms.mid = { value: ownMid };
    s.uniforms.reach = { value: new T.Vector2(ownR * 0.7, ownR * 1.16) };
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vAt;\nuniform vec3 mid;\nuniform vec2 reach;\nvoid main() {').replace('opacity * (', '(1.0 - smoothstep(reach.x, reach.y, distance(vAt.xz, mid.xz))) * opacity * (');
  };
  const ground = new T.Mesh(new T.PlaneGeometry(R * 14, R * 14), catcher);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = walls ? 0.03 : 0;
  ground.receiveShadow = true;
  if (floor) scene.add(ground);

  const lamp = (power: number, tint: string) => {
    const l = new T.DirectionalLight(tint, power);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = R * 0.004;
    l.shadow.radius = 2;
    Object.assign(l.shadow.camera, { left: -R * 1.25, right: R * 1.25, top: R * 1.25, bottom: -R * 1.25, near: R * 0.1, far: R * 8 });
    l.target.position.copy(mid);
    scene.add(l, l.target);
    return l;
  };
  const key = lamp(1.9, '#FFF6EA');
  const sky = lamp(2.35, '#EAF1FF');

  const dir = new T.Vector3(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch));
  const cam = new T.PerspectiveCamera(fov, w / h, R * 0.05, R * 60);
  cam.position.copy(mid).addScaledVector(dir, (R / Math.sin((fov * Math.PI) / 360)) * 1.15);
  cam.lookAt(mid);
  cam.updateMatrixWorld();

  // Fill the frame exactly: project every vertex, then scale the projection to fit.
  const lo = new T.Vector2(9, 9);
  const hi = new T.Vector2(-9, -9);
  const p = new T.Vector3();
  frame.updateMatrixWorld(true);
  frame.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const pos = o.geometry.attributes.position as T.BufferAttribute;
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(cam);
      lo.min(p as unknown as T.Vector2);
      hi.max(p as unknown as T.Vector2);
    }
  });
  const k = Math.min((2 - pad * 2) / (hi.x - lo.x), (2 - pad * 2) / (hi.y - lo.y));
  const base = cam.projectionMatrix.clone();
  const fit = (jx: number, jy: number) => {
    cam.projectionMatrix.copy(base).premultiply(new T.Matrix4().set(k, 0, 0, -k * (hi.x + lo.x) / 2 + jx, 0, k, 0, -k * (hi.y + lo.y) / 2 + jy, 0, 0, 1, 0, 0, 0, 0, 1));
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };

  const rt = new T.WebGLRenderTarget(w, h, { type: T.FloatType });
  const px = new Float32Array(w * h * 4);
  const sum = new Float32Array(w * h * 4);
  const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize();
  for (let s = 0; s < samples; s++) {
    const a = fract(s * 0.7548776662 + 0.5);
    const b = fract(s * 0.5698402910 + 0.5);
    const c = (s + 0.5) / samples;
    fit(((a - 0.5) * 2) / w, ((b - 0.5) * 2) / h);
    // Key light: a soft box up and to the left of the camera
    key.position.copy(mid).addScaledVector(dir, R * 2.2).addScaledVector(right, -R * (1.7 + (a - 0.5) * 1.5));
    key.position.y = mid.y + R * (3 + (b - 0.5) * 1.5);
    // Sky light: one point of the dome per frame
    const r = Math.sqrt(c * 0.86);
    const phi = 2 * Math.PI * fract(s * 0.6180339887);
    sky.position.set(mid.x + r * Math.cos(phi) * R * 4, mid.y + Math.sqrt(1 - r * r) * R * 4 + R * 0.12, mid.z + r * Math.sin(phi) * R * 4);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    for (let i = 0; i < px.length; i++) sum[i]! += px[i]!;
  }
  rt.dispose();

  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((h - 1 - y) * w + x) * 4;
    const o = (y * w + x) * 4;
    const al = Math.min(1, sum[i + 3]! / samples);
    if (al < 0.002) continue;
    const c = neutral([sum[i]! / samples / al, sum[i + 1]! / samples / al, sum[i + 2]! / samples / al]);
    out.data[o] = srgb(c[0]!);
    out.data[o + 1] = srgb(c[1]!);
    out.data[o + 2] = srgb(c[2]!);
    out.data[o + 3] = al * 255;
  }
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  el.getContext('2d')!.putImageData(out, 0, 0);
  return el.toDataURL('image/png');
}

declare global {
  interface Window { icons: string[]; roomLayers: string[]; still: (id: string, size: number, samples: number) => string; ready: boolean }
}

const room = { turn: Math.PI / 4, pitch: 0.56, pad: 0.012, fov: 9 };

window.icons = Object.keys(ICONS);
window.roomLayers = ['base', ...Object.keys(ROOM_ITEMS)];
window.still = (id, size, samples) => {
  if (id.startsWith('room-')) {
    const part = id.slice(5);
    const shell = roomShell();
    const dims = { w: size, h: Math.round(size * 0.9), samples, ...room, frame: shell };
    if (part === 'base') return shoot(shell, dims);
    return shoot(roomItem(part as RoomItem), { ...dims, walls: shell });
  }
  return shoot(ICONS[id]!(), { w: size, h: size, samples, turn: TURN[id] ?? 0.52, pitch: BUST.has(id) ? 0.12 : 0.36, pad: BUST.has(id) ? 0.01 : 0.07, fov: 20, floor: !BUST.has(id) });
};

await Promise.all(['A', '₹', '₂'].map((c) => document.fonts.load('800 40px "Anek Latin Variable"', c)));
window.ready = true;
