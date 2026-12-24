import type { T2 } from '../lib/i18n';

/* A sketch of Agra for the delivery and ambulance maps. Real places, with roads simplified to a few dozen points.
   shortcut: hand-placed coordinates good to about 300 m, swap for a map service once there is a backend. */

type P = [x: number, z: number];

const km = (lng: number, lat: number): P => [(lng - 78.005) * 98.75, (27.19 - lat) * 110.9];

export const NODES = {
  shop: km(78.0, 27.165),
  sr: km(78.0028, 27.1636),
  cantt: km(77.99, 27.158),
  pratap: km(78.0085, 27.1662),
  collect: km(78.0035, 27.176),
  district: km(78.0062, 27.182),
  stjohns: km(78.0062, 27.1892),
  hari: km(78.0045, 27.196),
  bhagwan: km(78.0085, 27.2035),
  khandari: km(77.9975, 27.207),
  guru: km(77.965, 27.213),
  sikandra: km(77.947, 27.22),
  bodla: km(77.963, 27.195),
  shahganj: km(77.977, 27.176),
  lohamandi: km(77.9885, 27.187),
  snmc: km(78.0125, 27.186),
  belanganj: km(78.022, 27.19),
  fort: km(78.018, 27.18),
  tajwest: km(78.035, 27.172),
  tajganj: km(78.042, 27.165),
  fatehabad: km(78.03, 27.1605),
  east: km(78.058, 27.158),
  water: km(78.029, 27.1985),
  rambagh: km(78.054, 27.205),
  kamla: km(78.023, 27.212),
  balkeshwar: km(78.037, 27.2095),
  dayalbagh: km(78.012, 27.225),
} satisfies Record<string, P>;

export type Node = keyof typeof NODES;

export const ROADS: [Node, Node, big?: 1][] = [
  ['sikandra', 'guru', 1], ['guru', 'khandari', 1], ['khandari', 'bhagwan', 1], ['bhagwan', 'water', 1], ['water', 'rambagh', 1],
  ['bhagwan', 'hari', 1], ['hari', 'stjohns', 1], ['stjohns', 'district', 1], ['district', 'collect', 1], ['collect', 'pratap', 1], ['pratap', 'fatehabad', 1], ['fatehabad', 'east', 1],
  ['water', 'belanganj'], ['belanganj', 'fort'], ['fort', 'tajwest'], ['tajwest', 'tajganj'], ['fatehabad', 'tajganj'],
  ['bhagwan', 'dayalbagh'], ['bhagwan', 'kamla'], ['kamla', 'balkeshwar'], ['balkeshwar', 'water'], ['kamla', 'dayalbagh'],
  ['pratap', 'sr'], ['sr', 'shop'], ['shop', 'cantt'], ['shop', 'shahganj'], ['shahganj', 'lohamandi'], ['lohamandi', 'hari'], ['shahganj', 'bodla'], ['bodla', 'sikandra'], ['lohamandi', 'khandari'],
  ['stjohns', 'snmc'], ['snmc', 'belanganj'], ['snmc', 'fort'], ['collect', 'fort'],
];

export const RIVER: P[] = [
  km(77.985, 27.262), km(78.012, 27.25), km(78.034, 27.24), km(78.044, 27.226), km(78.0465, 27.212), km(78.0425, 27.203), km(78.034, 27.195),
  km(78.0285, 27.188), km(78.0275, 27.181), km(78.036, 27.1768), km(78.046, 27.1772), km(78.057, 27.172), km(78.068, 27.163), km(78.092, 27.152),
];

export const TAJ = km(78.0421, 27.1748);
export const FORT = km(78.0211, 27.1795);

export const AREAS = {
  Dayalbagh: ['Dayalbagh', 'दयालबाग', 'dayalbagh'],
  'Kamla Nagar': ['Kamla Nagar', 'कमला नगर', 'kamla'],
  Khandari: ['Khandari', 'खंदारी', 'khandari'],
  Sikandra: ['Sikandra', 'सिकंदरा', 'sikandra'],
  Shahganj: ['Shahganj', 'शाहगंज', 'shahganj'],
  Lohamandi: ['Lohamandi', 'लोहामंडी', 'lohamandi'],
  Balkeshwar: ['Balkeshwar', 'बल्केश्वर', 'balkeshwar'],
  Tajganj: ['Tajganj', 'ताजगंज', 'tajganj'],
  Namner: ['Namner', 'नामनेर', 'shop'],
  'Agra Cantt': ['Agra Cantt', 'आगरा कैंट', 'cantt'],
} as const satisfies Record<string, readonly [string, string, Node]>;

export type Area = keyof typeof AREAS;
export const areaName = (a: Area): T2 => [AREAS[a][0], AREAS[a][1]];

export const HOSPITALS = {
  sn: { name: ['S.N. Medical College', 'एस.एन. मेडिकल कॉलेज'], node: 'snmc' },
  sr: { name: ['S.R. Hospital, Namner', 'एस.आर. हॉस्पिटल, नामनेर'], node: 'sr' },
  district: { name: ['District Hospital', 'ज़िला अस्पताल'], node: 'district' },
} as const satisfies Record<string, { name: T2; node: Node }>;
export type Hospital = keyof typeof HOSPITALS;

const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Shortest way along the sketched roads. */
export function route(from: Node, to: Node): P[] {
  const cost: Partial<Record<Node, number>> = { [from]: 0 };
  const via: Partial<Record<Node, Node>> = {};
  const open = new Set<Node>([from]);
  while (open.size) {
    const at = [...open].reduce((a, b) => (cost[a]! <= cost[b]! ? a : b));
    if (at === to) break;
    open.delete(at);
    for (const [a, b] of ROADS) {
      const next = a === at ? b : b === at ? a : undefined;
      if (!next) continue;
      const c = cost[at]! + dist(NODES[at], NODES[next]);
      if (c < (cost[next] ?? Infinity)) {
        cost[next] = c;
        via[next] = at;
        open.add(next);
      }
    }
  }
  const path: P[] = [NODES[to]];
  for (let n: Node | undefined = via[to]; n; n = via[n]) path.unshift(NODES[n]);
  return path;
}

export const length = (path: P[]) => path.slice(1).reduce((s, p, i) => s + dist(path[i]!, p), 0);

/** Road distance in whole kilometres, never less than one. */
export const kmBetween = (a: Node, b: Node) => Math.max(1, Math.round(length(route(a, b)) * 1.2));

/** Rounds the corners of a path (Chaikin), keeping both ends. */
export function smooth(path: P[], times = 3): P[] {
  let p = path;
  for (let t = 0; t < times && p.length > 2; t++) {
    const out: P[] = [p[0]!];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      if (i) out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (i < p.length - 2) out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(p[p.length - 1]!);
    p = out;
  }
  return p;
}

/** Point a fraction of the way along a path, with the heading there. */
export function along(path: P[], f: number): { at: P; dir: number } {
  let left = length(path) * Math.min(1, Math.max(0, f));
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    const d = dist(a, b);
    if (left <= d || i === path.length - 2) {
      const k = d ? Math.min(1, left / d) : 0;
      return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], dir: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
    }
    left -= d;
  }
  return { at: path[0]!, dir: 0 };
}
