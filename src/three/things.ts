import * as T from 'three';
import { encode } from 'uqr';
import { FONT, G, M, ball, bar, box, cyl, decal, lathe, mark, mesh, move, pill, pipe, plus, poly, rect, ring, screen, slab } from './kit';
import type { V3 } from './kit';
import { bed, drip, monitor, stand } from './machines';

const FRONT: V3 = [Math.PI / 2, 0, 0];

/** Rounds off a lathe outline so silhouettes stay smooth. */
const soft = (pts: [number, number][]) => new T.SplineCurve(pts.map((p) => new T.Vector2(...p))).getPoints(48).map((p): [number, number] => [p.x, p.y]);

/* ---------- People ---------- */

function bust(top: T.Material, skin: T.Material, hair: T.Material) {
  const tilt: V3 = [-0.52, 0, 0];
  return G(
    lathe([[0, 0], ...soft([[0.3, 0], [0.315, 0.06], [0.315, 0.14], [0.29, 0.25], [0.215, 0.335], [0.12, 0.38], [0.07, 0.42]]), [0, 0.42]], top, undefined, undefined, [1, 1, 0.62]),
    cyl(0.062, 0.16, skin, [0, 0.46, 0], undefined, 0.056),
    ball(0.165, skin, [0, 0.655, 0.012], [0.93, 1.08, 0.96]),
    ball(0.03, skin, [-0.153, 0.65, 0], [0.6, 1.1, 0.9]),
    ball(0.03, skin, [0.153, 0.65, 0], [0.6, 1.1, 0.9]),
    mesh(new T.SphereGeometry(0.178, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.54), hair, [0, 0.672, -0.004], tilt, [0.97, 1.06, 1]),
    // Face
    ball(0.0145, M.ink, [-0.056, 0.662, 0.158], [0.8, 1.25, 0.5]),
    ball(0.0145, M.ink, [0.056, 0.662, 0.158], [0.8, 1.25, 0.5]),
    ball(0.017, skin, [0, 0.628, 0.172], [0.9, 0.9, 0.9]),
    pipe([[-0.04, 0.594, 0.156], [-0.02, 0.581, 0.1625], [0, 0.577, 0.1645], [0.02, 0.581, 0.1625], [0.04, 0.594, 0.156]], 0.0058, M.red),
  );
}

/** V neck and a stethoscope. */
const scrubs = (skin: T.Material) => [
  ball(0.06, skin, [0, 0.395, 0.045], [0.95, 0.9, 1]),
  pipe([[-0.078, 0.418, 0.02], [-0.05, 0.385, 0.092], [0, 0.31, 0.158], [0.05, 0.385, 0.092], [0.078, 0.418, 0.02]], 0.012, M.navy),
  pipe([[0.085, 0.165, 0.196], [0.112, 0.27, 0.166], [0.108, 0.39, 0.07], [0.06, 0.44, -0.04], [-0.06, 0.44, -0.04], [-0.108, 0.39, 0.07], [-0.118, 0.27, 0.164], [-0.096, 0.15, 0.198]], 0.012, M.ink),
  cyl(0.034, 0.018, M.steel, [-0.094, 0.115, 0.2], [Math.PI / 2 - 0.05, 0, 0]),
  cyl(0.025, 0.021, M.ice, [-0.094, 0.115, 0.201], [Math.PI / 2 - 0.05, 0, 0]),
  bar([0.085, 0.165, 0.196], [0.066, 0.112, 0.204], 0.0065, M.steel),
  bar([0.085, 0.165, 0.196], [0.106, 0.112, 0.204], 0.0065, M.steel),
];

/** Collar, lanyard and name card. */
const polo = (skin: T.Material, collar: T.Material, strap: T.Material) => [
  ball(0.056, skin, [0, 0.4, 0.04], [0.95, 0.8, 1]),
  pipe([[-0.082, 0.42, 0.01], [-0.066, 0.4, 0.07], [0, 0.345, 0.135]], 0.018, collar),
  pipe([[0.082, 0.42, 0.01], [0.066, 0.4, 0.07], [0, 0.345, 0.135]], 0.018, collar),
  pipe([[-0.076, 0.38, 0.085], [-0.045, 0.27, 0.175], [0, 0.185, 0.198]], 0.007, strap),
  pipe([[0.076, 0.38, 0.085], [0.045, 0.27, 0.175], [0, 0.185, 0.198]], 0.007, strap),
  slab(rect(0.1, 0.13, 0.018), 0.014, M.white, [0, 0.115, 0.206]),
  plus(0.046, 0.01, M.red, [0, 0.13, 0.217]),
  slab(rect(0.06, 0.01, 0.004), 0.006, M.shade, [0, 0.082, 0.215]),
];

const bun = (hair: T.Material) => ball(0.075, hair, [0, 0.868, -0.075]);
const glasses = (m: T.Material) => [
  ring(0.041, 0.0065, m, [-0.057, 0.662, 0.168]),
  ring(0.041, 0.0065, m, [0.057, 0.662, 0.168]),
  bar([-0.016, 0.668, 0.174], [0.016, 0.668, 0.174], 0.0055, m),
  bar([-0.096, 0.668, 0.162], [-0.156, 0.668, 0.03], 0.005, m),
  bar([0.096, 0.668, 0.162], [0.156, 0.668, 0.03], 0.005, m),
];

export const nurse = () => bust(M.blue, M.skin, M.hair).add(bun(M.hair), ...scrubs(M.skin));
export const attendant = () => bust(M.plum, M.skin, M.hair).add(...polo(M.skin, M.orchid, M.yellow));

/* The crew. One portrait each, so a family can tell who is at the door. */

const moustache = (hair: T.Material) => pipe([[-0.05, 0.6, 0.155], [-0.024, 0.612, 0.168], [0, 0.609, 0.171], [0.024, 0.612, 0.168], [0.05, 0.6, 0.155]], 0.0095, hair);
const beard = (hair: T.Material) => mesh(new T.SphereGeometry(0.171, 40, 28, 0, Math.PI * 2, Math.PI * 0.63, Math.PI * 0.37), hair, [0, 0.655, 0.013], [0.16, 0, 0], [0.95, 1.09, 0.97]);
const swept = (hair: T.Material, side = 1) => ball(0.135, hair, [0.032 * side, 0.768, 0.032], [1.12, 0.76, 1.02]);

export const CREW = {
  rakesh: () => bust(M.blue, M.brown, M.hair).add(
    ...polo(M.brown, M.navy, M.yellow), moustache(M.hair),
    mesh(new T.SphereGeometry(0.186, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), M.navy, [0, 0.7, -0.004], [-0.2, 0, 0], [0.98, 0.95, 1.02]),
    cyl(0.118, 0.014, M.navy, [0, 0.742, 0.135], [0.12, 0, 0]),
    ball(0.016, M.yellow, [0, 0.876, -0.036], [1, 0.5, 1]),
  ),
  imran: () => bust(M.red, M.fair, M.hair).add(...polo(M.fair, M.white, M.navy), beard(M.hair), moustache(M.hair), swept(M.hair)),
  suresh: () => bust(M.red, M.skin, M.silver).add(...polo(M.skin, M.white, M.navy), moustache(M.silver), ...glasses(M.navy)),
  sunita: nurse,
  meena: () => bust(M.sky, M.fair, M.hair).add(
    ...scrubs(M.fair),
    ball(0.19, M.hair, [0, 0.64, -0.055], [0.98, 1.05, 0.74]),
    ...[0, 1, 2, 3, 4].map((i) => ball(0.05 - i * 0.004, M.hair, [0.165 + i * 0.008, 0.5 - i * 0.072, 0.045 + i * 0.03], [0.9, 1, 0.8])),
    ring(0.03, 0.009, M.yellow, [0.2, 0.175, 0.185], [1.35, 0, 0]),
  ),
  arun: () => bust(M.plum, M.dark, M.hair).add(...polo(M.dark, M.orchid, M.yellow), swept(M.hair, -1)),
  kavita: () => bust(M.plum, M.brown, M.hair).add(
    ...polo(M.brown, M.orchid, M.yellow),
    ball(0.2, M.hair, [0, 0.62, -0.05], [1.02, 1.16, 0.76]),
    ball(0.07, M.hair, [-0.155, 0.5, 0.01], [0.62, 1.5, 0.95]),
    ball(0.07, M.hair, [0.155, 0.5, 0.01], [0.62, 1.5, 0.95]),
  ),
  rohit: () => bust(M.ice, M.skin, M.hair).add(...polo(M.skin, M.blue, M.red), ...glasses(M.ink), ball(0.125, M.hair, [0.012, 0.79, 0.045], [1.04, 0.86, 0.98])),
};

export function elder() {
  const g = bust(M.linen, M.skin, M.silver);
  g.add(
    ball(0.07, M.silver, [0, 0.86, -0.075]),
    ...glasses(M.plum),
    // Shawl
    pipe([[0.03, 0.03, 0.205], [-0.05, 0.16, 0.2], [-0.15, 0.3, 0.13], [-0.13, 0.385, 0], [0, 0.41, -0.09], [0.13, 0.385, 0], [0.15, 0.3, 0.13], [0.09, 0.16, 0.198], [0.06, 0.03, 0.208]], 0.05, M.orchid),
  );
  return g;
}

/** Whole figure for the room, about 1.6 m tall. */
export function standingNurse() {
  const b = nurse();
  return G(
    move(b, [0, 0.92, 0], undefined, 0.84),
    lathe([[0, 0.5], [0.2, 0.5], [0.225, 0.62], [0.235, 0.8], [0.25, 0.98], [0, 0.98]], M.blue, undefined, undefined, [1, 1, 0.66]),
    pill(0.072, 0.42, M.blue, [-0.085, 0.36, 0]),
    pill(0.072, 0.42, M.blue, [0.085, 0.36, 0]),
    box(0.11, 0.075, 0.2, 0.034, M.white, [-0.085, 0.038, 0.03]),
    box(0.11, 0.075, 0.2, 0.034, M.white, [0.085, 0.038, 0.03]),
    pipe([[-0.225, 1.15, 0.01], [-0.28, 1, 0.05], [-0.23, 0.87, 0.16], [-0.12, 0.9, 0.23]], 0.05, M.blue),
    pipe([[0.225, 1.15, 0.01], [0.28, 1, 0.05], [0.23, 0.87, 0.16], [0.12, 0.9, 0.23]], 0.05, M.blue),
    ball(0.048, M.skin, [-0.095, 0.915, 0.245]),
    ball(0.048, M.skin, [0.095, 0.915, 0.245]),
    slab(rect(0.24, 0.3, 0.02), 0.02, M.sky, [0, 0.98, 0.27], [-0.35, 0, 0]),
    slab(rect(0.2, 0.25, 0.01), 0.012, M.white, [0, 0.975, 0.284], [-0.35, 0, 0]),
  );
}

/* ---------- Vehicles, facing +x ---------- */

function wheel(R: number, x: number, z: number, wide: number) {
  return G(
    cyl(R, wide, M.ink, [x, R, z], FRONT),
    cyl(R * 0.62, wide * 1.06, M.shade, [x, R, z], FRONT),
    cyl(R * 0.2, wide * 1.12, M.steel, [x, R, z], FRONT),
  );
}

const arch = (R: number, x: number, wide: number) =>
  mesh(new T.CylinderGeometry(R, R, wide, 36, 1, false, Math.PI / 2, Math.PI), M.ink, [x, 0.36, 0], FRONT);

export function ambulance() {
  const W = 1.82;
  const g = G(
    slab(poly([[-2.3, 0.4], [-2.3, 2.12], [0.98, 2.18], [1.64, 1.46], [2.27, 1.22], [2.36, 0.9], [2.36, 0.4]], 0.16), W, M.shell, undefined, undefined, 0.1),
    // Glass
    box(0.84, 0.05, 1.5, 0.02, M.window, [1.385, 1.889, 0], [0, 0, -0.829]),
    slab(poly([[0.36, 1.42], [0.36, 1.98], [0.9, 1.98], [1.4, 1.42]], 0.06), W + 0.03, M.window),
    slab(rect(1.92, 0.5, 0.08, -1, 1.71), W + 0.03, M.ice),
    // Livery
    slab(rect(4.02, 0.17, 0.03, -0.27, 1.18), W + 0.034, M.red, undefined, undefined, 0.006),
    slab(rect(4.3, 0.06, 0.02, -0.13, 1.03), W + 0.034, M.blue, undefined, undefined, 0.006),
    slab(rect(0.014, 1.5, 0.004, 0.24, 1.25), W + 0.036, M.shade, undefined, undefined, 0.003),
    // Nose and tail
    box(0.2, 0.24, W + 0.06, 0.07, M.ink, [2.41, 0.52, 0]),
    box(0.06, 0.13, 0.8, 0.03, M.ink, [2.45, 0.9, 0]),
    box(0.14, 0.17, 0.32, 0.05, M.lamp, [2.4, 0.95, 0.64]),
    box(0.14, 0.17, 0.32, 0.05, M.lamp, [2.4, 0.95, -0.64]),
    box(0.06, 0.42, 0.12, 0.02, M.red, [-2.395, 1.2, 0.78]),
    box(0.06, 0.42, 0.12, 0.02, M.red, [-2.395, 1.2, -0.78]),
    move(G(plus(0.34, 0.03, M.red, undefined, [-Math.PI / 2, 0, 0])), [1.99, 1.446, 0], [0, 0, -0.364]),
    // Roof
    box(0.8, 0.13, 0.9, 0.06, M.shell, [-1.2, 2.2, 0]),
    box(0.4, 0.07, 1.24, 0.03, M.ink, [0.5, 2.22, 0]),
    arch(0.45, 1.46, W + 0.012),
    arch(0.45, -1.42, W + 0.012),
  );
  const blue = box(0.34, 0.17, 0.54, 0.07, M.beaconBlue, [0.5, 2.32, 0.31]);
  const red = box(0.34, 0.17, 0.54, 0.07, M.beaconRed, [0.5, 2.32, -0.31]);
  blue.name = 'beaconBlue';
  red.name = 'beaconRed';
  g.add(blue, red);
  for (const s of [-1, 1]) {
    const face: V3 = [0, s > 0 ? 0 : Math.PI, 0];
    g.add(
      wheel(0.36, 1.46, s * 0.8, 0.24),
      wheel(0.36, -1.42, s * 0.8, 0.24),
      plus(0.36, 0.03, M.red, [-1, 1.71, s * 0.94], face),
      box(0.16, 0.035, 0.02, 0.01, M.ink, [0.4, 1.32, s * 0.935]),
      box(0.1, 0.2, 0.14, 0.04, M.ink, [1.24, 1.5, s * 1.03]),
      decal(1.62, 0.3, (c, w, h) => {
        c.fillStyle = '#0B1F5C';
        c.textAlign = 'center';
        c.font = `800 ${h * 0.86}px ${FONT}`;
        c.fillText('AMBULANCE', w / 2, h * 0.8, w);
      }, [-0.4, 0.8, s * 0.922], face),
    );
  }
  return g;
}

/** The small goods carrier that delivers machines. */
export function truck() {
  const g = G(
    box(3.5, 0.16, 0.86, 0.04, M.ink, [-0.05, 0.46, 0]),
    slab(poly([[0.52, 0.42], [0.52, 1.8], [1.2, 1.82], [1.68, 1.16], [1.88, 1.02], [1.92, 0.42]], 0.12), 1.44, M.blue, undefined, undefined, 0.08),
    box(0.7, 0.05, 1.18, 0.02, M.window, [1.504, 1.537, 0], [0, 0, -0.942]),
    slab(poly([[0.7, 1.12], [0.7, 1.62], [1.13, 1.62], [1.46, 1.12]], 0.06), 1.475, M.window),
    box(0.16, 0.2, 1.5, 0.06, M.ink, [1.95, 0.5, 0]),
    box(0.1, 0.17, 0.26, 0.05, M.lamp, [1.965, 0.8, 0.48]),
    box(0.1, 0.17, 0.26, 0.05, M.lamp, [1.965, 0.8, -0.48]),
    box(2.3, 1.36, 1.56, 0.06, M.shell, [-0.72, 1.24, 0]),
    slab(rect(2.32, 0.1, 0.02, -0.72, 0.68), 1.585, M.red, undefined, undefined, 0.006),
    slab(rect(2.32, 0.05, 0.02, -0.72, 0.79), 1.585, M.plum, undefined, undefined, 0.006),
    arch(0.34, 1.2, 1.46),
  );
  for (const s of [-1, 1]) {
    const face: V3 = [0, s > 0 ? 0 : Math.PI, 0];
    g.add(
      wheel(0.29, 1.2, s * 0.64, 0.2),
      wheel(0.29, -1.2, s * 0.64, 0.2),
      decal(1.9, 0.72, (c, w, h) => {
        c.save();
        c.translate(w * 0.01, h * 0.08);
        mark(c, h * 0.84, h * 0.84);
        c.restore();
        c.font = `800 ${h * 0.31}px ${FONT}`;
        c.fillStyle = '#C3141B';
        c.fillText('City', w * 0.38, h * 0.44);
        c.fillStyle = '#0556C9';
        c.fillText('Health Care', w * 0.38, h * 0.78, w * 0.6);
      }, [-0.72, 1.32, s * 0.783], face),
    );
  }
  return g;
}

/* ---------- Care, papers, money ---------- */

export function physio() {
  const g = G(
    ball(0.25, M.sky, [-0.1, 0.25, -0.12]),
    move(G(...[-0.15, -0.075, 0, 0.075, 0.15].map((h) => ring(Math.sqrt(0.0625 - h * h) + 0.001, 0.0055, M.ice, [0, h, 0], FRONT))), [-0.1, 0.25, -0.12], [0.35, 0, -0.3]),
  );
  const head = (x: number) => G(cyl(0.092, 0.075, M.plum, [x, 0, 0], [0, 0, Math.PI / 2]), cyl(0.072, 0.05, M.orchid, [x + Math.sign(x) * 0.055, 0, 0], [0, 0, Math.PI / 2]));
  g.add(move(G(cyl(0.024, 0.3, M.steel, undefined, [0, 0, Math.PI / 2]), head(0.14), head(-0.14)), [0.13, 0.093, 0.2], [0, 0.45, 0]));
  return g;
}

export function sample() {
  const g = G(box(0.52, 0.06, 0.2, 0.025, M.blue, [0, 0.03, 0]), box(0.52, 0.035, 0.2, 0.016, M.blue, [0, 0.26, 0]));
  for (const x of [-0.235, 0.235]) g.add(box(0.035, 0.24, 0.16, 0.014, M.blue, [x, 0.14, 0]));
  ([[-0.14, M.red, M.blood, 0.15], [0, M.plum, M.blood, 0.2], [0.14, M.yellow, M.yellow, 0.12]] as const).forEach(([x, cap, fill, h]) => {
    g.add(pill(0.042, 0.29, M.tube, [x, 0.255, 0]), pill(0.037, h, fill, [x, 0.095 + h / 2, 0]), cyl(0.05, 0.075, cap, [x, 0.44, 0]), cyl(0.05, 0.012, M.white, [x, 0.396, 0]));
  });
  g.add(lathe(soft([[0, 0], [0.045, 0.01], [0.068, 0.05], [0.055, 0.105], [0.025, 0.16], [0, 0.205]]), M.red, [0.29, 0.02, 0.2]));
  return g;
}

function capsule(a: T.Material, b: T.Material) {
  const half: [number, number][] = [[0.046, 0]];
  for (let i = 0; i <= 8; i++) half.push([0.046 * Math.cos((i / 8) * Math.PI / 2), 0.055 + 0.046 * Math.sin((i / 8) * Math.PI / 2)]);
  return G(lathe(half, a), move(lathe(half.map(([x, y]) => [x * 0.97, y] as [number, number]), b), undefined, [Math.PI, 0, 0]));
}

export function medicines() {
  const g = G(
    lathe([[0, 0], [0.145, 0], [0.155, 0.012], [0.155, 0.29], [0.13, 0.325], [0.105, 0.335], [0, 0.335]], M.shell, [-0.07, 0, -0.04]),
    cyl(0.122, 0.095, M.blue, [-0.07, 0.39, -0.04]),
    cyl(0.126, 0.02, M.navy, [-0.07, 0.35, -0.04]),
    decal(0.32, 0.19, (c, w, h) => {
      c.fillStyle = '#0B5CD6';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#FFFFFF';
      c.fillRect(w * 0.44, h * 0.2, w * 0.12, h * 0.6);
      c.fillRect(w * 0.5 - h * 0.3, h * 0.5 - w * 0.06, h * 0.6, w * 0.12);
    }, [-0.07, 0.15, -0.04], [0, 0.15, 0], 0.157),
    move(capsule(M.red, M.white), [0.17, 0.047, 0.16], [0, 0.5, Math.PI / 2]),
    move(capsule(M.plum, M.orchid), [0.02, 0.047, 0.26], [0, -0.4, Math.PI / 2]),
    move(capsule(M.sky, M.white), [0.26, 0.06, -0.01], [0.3, 0.2, 0.9]),
  );
  return g;
}

export function icu() {
  return G(bed(), move(stand(monitor(), 0.98), [-0.78, 0, -0.78], [0, 0.35, 0]), move(drip(), [0.12, 0, -0.78]));
}

export function pay() {
  const g = G(
    slab(rect(0.46, 0.9, 0.08), 0.055, M.ink, [0, 0.47, 0], [-0.1, 0, 0], 0.018),
    screen(0.405, 0.835, (c, w, h) => {
      c.fillStyle = '#F6F7FC';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#17734A';
      c.beginPath();
      c.arc(w / 2, h * 0.34, w * 0.24, 0, 7);
      c.fill();
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = w * 0.055;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(w * 0.39, h * 0.345);
      c.lineTo(w * 0.47, h * 0.382);
      c.lineTo(w * 0.62, h * 0.3);
      c.stroke();
      c.fillStyle = '#0B1F5C';
      c.textAlign = 'center';
      c.font = `800 ${w * 0.2}px ${FONT}`;
      c.fillText('Paid', w / 2, h * 0.62);
      c.fillStyle = '#0B5CD6';
      c.beginPath();
      c.roundRect(w * 0.12, h * 0.78, w * 0.76, h * 0.11, w * 0.05);
      c.fill();
    }, [0, 0.473, 0.0295], [-0.1, 0, 0]),
  );
  const coin = G(cyl(0.17, 0.045, M.yellow, undefined, FRONT), ring(0.155, 0.014, M.yellow, [0, 0, 0.02]), decal(0.22, 0.22, (c, w, h) => {
    c.fillStyle = '#9A5B00';
    c.textAlign = 'center';
    c.font = `800 ${h * 0.95}px ${FONT}`;
    c.fillText('₹', w / 2, h * 0.84);
  }, [0, 0, 0.0245]));
  g.add(move(coin, [0.24, 0.175, 0.16], [-0.12, -0.25, 0.1]));
  return g;
}

export function papers() {
  const lean: V3 = [-0.14, 0, 0];
  const pen = G(cyl(0.02, 0.4, M.plum, [0, 0.24, 0]), cyl(0.004, 0.05, M.steel, [0, 0.016, 0], undefined, 0.019), cyl(0.0205, 0.03, M.yellow, [0, 0.36, 0]));
  return G(
    move(G(
      slab(rect(0.6, 0.8, 0.05), 0.04, M.blue, [0, 0.4, 0]),
      slab(rect(0.51, 0.66, 0.02), 0.014, M.white, [0, 0.375, 0.024], undefined, 0.003),
      box(0.24, 0.075, 0.04, 0.018, M.steel, [0, 0.765, 0.034]),
      cyl(0.03, 0.05, M.steel, [0, 0.81, 0.02], FRONT),
      decal(0.47, 0.6, (c, w, h) => {
        c.fillStyle = '#0B1F5C';
        c.fillRect(w * 0.06, h * 0.1, w * 0.5, h * 0.045);
        c.fillStyle = '#C9D3EA';
        [0.24, 0.32, 0.4, 0.48].forEach((y, i) => c.fillRect(w * 0.06, h * y, w * [0.88, 0.8, 0.88, 0.55][i]!, h * 0.03));
        c.strokeStyle = '#0556C9';
        c.lineWidth = w * 0.018;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(w * 0.1, h * 0.76);
        c.bezierCurveTo(w * 0.18, h * 0.58, w * 0.24, h * 0.62, w * 0.2, h * 0.76);
        c.bezierCurveTo(w * 0.17, h * 0.84, w * 0.28, h * 0.66, w * 0.32, h * 0.72);
        c.bezierCurveTo(w * 0.35, h * 0.8, w * 0.4, h * 0.66, w * 0.46, h * 0.73);
        c.stroke();
        c.fillStyle = '#C9D3EA';
        c.fillRect(w * 0.06, h * 0.84, w * 0.5, h * 0.012);
      }, [0, 0.36, 0.0325]),
    ), undefined, lean),
    move(pen, [0.2, 0.012, 0.14], [0.05, 0, -0.34]),
  );
}

export function calendar() {
  const g = G(
    slab(rect(0.74, 0.7, 0.07), 0.1, M.white, [0, 0.36, 0], undefined, 0.02),
    slab(rect(0.74, 0.19, 0.06), 0.11, M.red, [0, 0.63, 0], undefined, 0.02),
    decal(0.62, 0.42, (c, w, h) => {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
        c.fillStyle = r === 1 && i === 3 ? '#FFFFFF00' : r === 0 && i < 2 ? '#E4EBFB' : '#C6D3F0';
        c.beginPath();
        c.roundRect(w * (0.03 + i * 0.195), h * (0.06 + r * 0.31), w * 0.14, h * 0.21, 10);
        c.fill();
      }
    }, [0, 0.305, 0.051]),
    cyl(0.072, 0.045, M.blue, [0.125, 0.3, 0.06], FRONT),
    pipe([[0.097, 0.302, 0.09], [0.118, 0.28, 0.09], [0.156, 0.325, 0.09]], 0.0085, M.white),
  );
  for (const x of [-0.2, 0.2]) g.add(pipe([[x, 0.62, 0.07], [x, 0.72, 0.075], [x, 0.765, 0], [x, 0.72, -0.075], [x, 0.62, -0.07]], 0.017, M.steel));
  return g;
}

export function clean() {
  const s = new T.Shape();
  s.moveTo(0, 0.84);
  s.bezierCurveTo(0.14, 0.76, 0.26, 0.73, 0.34, 0.72);
  s.bezierCurveTo(0.36, 0.38, 0.24, 0.14, 0, 0.02);
  s.bezierCurveTo(-0.24, 0.14, -0.36, 0.38, -0.34, 0.72);
  s.bezierCurveTo(-0.26, 0.73, -0.14, 0.76, 0, 0.84);
  const spark = (r: number) => slab(poly([[0, r], [r * 0.2, r * 0.2], [r, 0], [r * 0.2, -r * 0.2], [0, -r], [-r * 0.2, -r * 0.2], [-r, 0], [-r * 0.2, r * 0.2]], r * 0.06), 0.03, M.yellow);
  const inner = slab(s, 0.13, M.sky, [0, 0.085, 0.012], undefined, 0.02);
  inner.scale.set(0.8, 0.8, 1);
  return G(
    slab(s, 0.12, M.blue, undefined, undefined, 0.03),
    inner,
    pipe([[-0.14, 0.45, 0.09], [-0.045, 0.34, 0.09], [0.15, 0.56, 0.09]], 0.034, M.white),
    move(spark(0.1), [0.35, 0.82, 0.05]),
    move(spark(0.055), [-0.36, 0.24, 0.08]),
    ball(0.05, M.glass, [0.36, 0.2, 0.1]),
    ball(0.03, M.glass, [0.42, 0.31, 0.06]),
  );
}

export function sticker() {
  const { data, size } = encode('CHC:bipap-3', { ecc: 'M', border: 0 });
  const g = G(
    slab(rect(0.66, 0.66, 0.07), 0.05, M.white, [0, 0.4, 0], [0, 0, 0.05], 0.016),
    decal(0.5, 0.5, (c, w, h) => {
      c.fillStyle = '#0B1F5C';
      const u = w / size;
      data.forEach((row, y) => row.forEach((on, x) => on && c.fillRect(Math.floor(x * u), Math.floor((y * h) / size), Math.ceil(u), Math.ceil(u))));
    }, [0, 0.4, 0.027], [0, 0, 0.05]),
  );
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(box(0.2, 0.05, 0.05, 0.018, M.red, [sx * 0.36, 0.4 + sy * 0.44, 0.06]), box(0.05, 0.2, 0.05, 0.018, M.red, [sx * 0.44, 0.4 + sy * 0.36, 0.06]));
  return g;
}

export function bell() {
  return G(
    lathe([[0, 0.14], ...soft([[0.3, 0.14], [0.335, 0.165], [0.315, 0.21], [0.25, 0.28], [0.225, 0.38], [0.21, 0.52], [0.16, 0.65], [0.08, 0.715], [0, 0.73]])], M.yellow),
    ball(0.075, M.red, [0, 0.105, 0]),
    ring(0.05, 0.018, M.yellow, [0, 0.765, 0]),
    ball(0.085, M.red, [0.24, 0.62, 0.14]),
  );
}

export function shop() {
  const g = G(
    box(2.2, 1.5, 1.4, 0.05, M.shell, [0, 0.77, 0]),
    box(2.36, 0.08, 1.56, 0.03, M.shade, [0, 0.04, 0]),
    box(2.3, 0.44, 0.12, 0.04, M.navy, [0, 1.68, 0.66]),
    decal(2.1, 0.36, (c, w, h) => {
      c.save();
      c.translate(0, h * 0.02);
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(h * 0.48, h * 0.48, h * 0.48, 0, 7);
      c.fill();
      c.translate(h * 0.08, h * 0.08);
      mark(c, h * 0.8, h * 0.8);
      c.restore();
      c.fillStyle = '#FFFFFF';
      c.font = `800 ${h * 0.66}px ${FONT}`;
      c.fillText('City Health Care', w * 0.2, h * 0.7, w * 0.78);
    }, [0, 1.68, 0.723]),
    box(0.66, 1, 0.05, 0.03, M.window, [0.62, 0.58, 0.7]),
    box(1.06, 0.72, 0.05, 0.03, M.window, [-0.42, 0.74, 0.7]),
    cyl(0.02, 0.24, M.steel, [0.38, 0.58, 0.74]),
  );
  for (let i = 0; i < 8; i++) g.add(box(0.274, 0.05, 0.52, 0.02, [M.red, M.white][i % 2]!, [-0.98 + i * 0.28, 1.3, 0.9], [0.5, 0, 0]));
  return g;
}
