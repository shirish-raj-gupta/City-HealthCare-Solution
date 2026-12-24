import * as T from 'three';
import { G, M, ball, box, cyl, lathe, mesh, move, pipe, rect, slab } from './kit';
import type { V3 } from './kit';
import { bed, bipap, concentrator, cylinder, drip, monitor, nebulizer, pump, stand, suction, ventilator, wheelchair } from './machines';
import { standingNurse } from './things';

/* The patient's room: 3.5 m by 2.9 m, two walls cut away towards the viewer. */

const X = 1.75;
const Z = 1.45;
const H = 1.9;

/** Things a family can put in the room, each with its own place on the floor. */
export const ROOM_ITEMS = {
  monitor: { make: () => stand(monitor(), 1), at: [-1.36, 0, -1.12], turn: 0.75 },
  pump: { make: () => G(drip(), move(pump(), [0.02, 1.02, 0.09], undefined, 0.9)), at: [-0.76, 0, -1.14], turn: 0.55 },
  ventilator: { make: ventilator, at: [-0.14, 0, -1.1], turn: 0.5 },
  bed: { make: bed, at: [-0.56, 0, -0.34], turn: 0 },
  bipap: { make: bipap, at: [-1.44, 0.56, 0.44], turn: 0.9 },
  nebulizer: { make: nebulizer, at: [-1.44, 0.56, 0.44], turn: 0.9 },
  suction: { make: suction, at: [0.46, 0, -1.14], turn: 0.55 },
  concentrator: { make: concentrator, at: [-1.38, 0, 1.04], turn: 0.85 },
  cylinder: { make: cylinder, at: [0.92, 0, -1.2], turn: 0.6 },
  nurse: { make: standingNurse, at: [-0.16, 0, 0.62], turn: 0.5 },
  wheelchair: { make: wheelchair, at: [1.06, 0, 0.5], turn: -0.5 },
} satisfies Record<string, { make: () => T.Object3D; at: V3; turn: number }>;

export type RoomItem = keyof typeof ROOM_ITEMS;

export function roomItem(id: RoomItem) {
  const { make, at, turn } = ROOM_ITEMS[id];
  return move(G(make()), at, [0, turn, 0]);
}

export function roomShell() {
  const g = G(
    // Floor with a visible edge, boards running along the room
    box(X * 2 + 0.16, 0.14, Z * 2 + 0.16, 0.05, M.shade, [0, -0.09, 0]),
    box(X * 2, 0.04, Z * 2, 0.02, M.wood, [0, -0.02, 0]),
    box(X * 2 + 0.16, H + 0.16, 0.1, 0.04, M.wall, [0, H / 2 - 0.08, -Z - 0.05]),
    box(0.1, H + 0.16, Z * 2 + 0.16, 0.04, M.wallSide, [-X - 0.05, H / 2 - 0.08, 0]),
    box(X * 2, 0.1, 0.03, 0.01, M.white, [0, 0.05, -Z + 0.015]),
    box(0.03, 0.1, Z * 2, 0.01, M.white, [-X + 0.015, 0.05, 0]),
    slab(rect(1.9, 1.24, 0.12), 0.024, M.rug, [0.5, 0.012, 0.68], [-Math.PI / 2, 0, 0]),
    slab(rect(1.7, 1.04, 0.08), 0.026, M.orchid, [0.5, 0.0135, 0.68], [-Math.PI / 2, 0, 0]),
    slab(rect(1.6, 0.94, 0.06), 0.028, M.rug, [0.5, 0.015, 0.68], [-Math.PI / 2, 0, 0]),
  );
  for (let i = 1; i < 9; i++) g.add(box(X * 2, 0.002, 0.007, 0.001, M.shade, [0, 0.0005, -Z + i * 0.322]));

  // Window on the right-hand wall, with curtains
  const w = G(
    box(1.1, 0.96, 0.05, 0.02, M.white, [0, 0, 0]),
    box(0.98, 0.84, 0.06, 0.01, M.ice, [0, 0, 0]),
    box(0.04, 0.84, 0.07, 0.01, M.white),
    box(0.98, 0.04, 0.07, 0.01, M.white, [0, 0.08, 0]),
    cyl(0.016, 1.6, M.steel, [0, 0.57, 0.1], [0, 0, Math.PI / 2]),
  );
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) w.add(box(0.09, 1.16, 0.07, 0.03, M.white, [s * (0.44 + i * 0.075), -0.01, 0.08 + (i % 2) * 0.02]));
  g.add(move(w, [0.5, 1.22, -Z + 0.02]));

  // Pictures on the left-hand wall
  const frame = (m: T.Material, a: number, b: number) => G(box(0.03, b, a, 0.01, m), box(0.034, b * 0.76, a * 0.74, 0.004, M.white), ball(Math.min(a, b) * 0.2, M.sky, [0.01, 0, 0], [0.2, 1, 1]));
  g.add(move(frame(M.plum, 0.4, 0.52), [-X + 0.02, 1.34, 0.95]), move(frame(M.blue, 0.28, 0.34), [-X + 0.02, 1.42, 0.52]));

  // Bedside table
  g.add(
    box(0.46, 0.05, 0.46, 0.02, M.wood, [-1.44, 0.535, 0.44]),
    box(0.42, 0.42, 0.42, 0.025, M.white, [-1.44, 0.3, 0.44]),
    box(0.02, 0.15, 0.34, 0.01, M.wallSide, [-1.225, 0.4, 0.44]),
    box(0.02, 0.15, 0.34, 0.01, M.wallSide, [-1.225, 0.21, 0.44]),
    ball(0.016, M.plum, [-1.208, 0.4, 0.44]),
    ball(0.016, M.plum, [-1.208, 0.21, 0.44]),
  );

  // Reading lamp by the head of the bed
  g.add(
    cyl(0.12, 0.02, M.navy, [-1.58, 0.012, -1.02]),
    cyl(0.011, 1.42, M.navy, [-1.58, 0.72, -1.02]),
    lathe([[0, 0.005], [0.16, 0], [0.115, 0.22], [0, 0.22]], M.lamp, [-1.58, 1.36, -1.02]),
  );

  // Plant by the window
  const plant = G(lathe([[0, 0], [0.11, 0], [0.15, 0.24], [0.13, 0.24], [0.12, 0.2], [0, 0.2]], M.plum));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = 0.12 + (i % 3) * 0.07;
    plant.add(pipe([[0, 0.2, 0], [Math.cos(a) * r * 0.4, 0.45, Math.sin(a) * r * 0.4], [Math.cos(a) * r, 0.6 + (i % 4) * 0.06, Math.sin(a) * r]], 0.008, M.leaf));
    plant.add(mesh(new T.SphereGeometry(0.1, 18, 12), M.leaf, [Math.cos(a) * r, 0.62 + (i % 4) * 0.07, Math.sin(a) * r], [0.5, a, 0.4], [0.5, 1.2, 0.22]));
  }
  g.add(move(plant, [1.48, 0, -1.18]));
  return g;
}
