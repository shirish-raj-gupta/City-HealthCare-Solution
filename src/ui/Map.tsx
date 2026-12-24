import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AREAS, FORT, HOSPITALS, NODES, RIVER, ROADS, TAJ, route, smooth } from '../data/agra';
import type { Node } from '../data/agra';
import type { Lang } from '../lib/i18n';
import { useL, useLang } from '../lib/i18n';

/** The part of Agra the sketch covers, in kilometres around the city centre. */
export const BOX = { x: -7.4, z: -6.6, w: 14.8, h: 11.8 };

type P = readonly [number, number];
const trace = (g: CanvasRenderingContext2D, pts: readonly P[]) => {
  g.beginPath();
  pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
};

/** Paints the city. One unit is one kilometre; the caller has already set the scale. */
export function paint(g: CanvasRenderingContext2D) {
  g.fillStyle = '#dfe7f8';
  g.fillRect(BOX.x - 9, BOX.z - 9, BOX.w + 18, BOX.h + 18);
  g.lineCap = g.lineJoin = 'round';
  // Parks and the Taj gardens
  g.fillStyle = '#c4e3d0';
  for (const [x, z, r] of [[TAJ[0] - 0.1, TAJ[1] + 0.35, 0.62], [TAJ[0] - 1.1, TAJ[1] + 0.05, 0.5], [0.4, -4.6, 0.75], [-5.9, -3.75, 0.45], [-1, 3.4, 0.4], [1.2, -0.95, 0.28]] as const) {
    g.beginPath();
    g.ellipse(x, z, r, r * 0.72, 0.3, 0, 7);
    g.fill();
  }
  g.strokeStyle = '#8fc0f2';
  g.lineWidth = 0.52;
  trace(g, smooth(RIVER));
  g.stroke();
  g.strokeStyle = '#a9d0f7';
  g.lineWidth = 0.36;
  g.stroke();
  for (const big of [false, true]) {
    for (const [a, b, isBig] of ROADS) {
      if (!!isBig !== big) continue;
      g.strokeStyle = '#ffffff';
      g.lineWidth = big ? 0.15 : 0.095;
      trace(g, [NODES[a], NODES[b]]);
      g.stroke();
    }
  }
  g.fillStyle = '#fff';
  g.fillRect(TAJ[0] - 0.13, TAJ[1] - 0.13, 0.26, 0.26);
  g.fillStyle = '#c9675e';
  g.fillRect(FORT[0] - 0.16, FORT[1] - 0.13, 0.32, 0.26);
}

type Box = [x0: number, z0: number, x1: number, z1: number];

/** Writes the place names, `px` units to a screen pixel. Each goes on the first side of its point where it covers no pin and no other name. */
function names(g: CanvasRenderingContext2D, lang: Lang, px: number, taken: Box[]) {
  const i = lang === 'hi' ? 1 : 0;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeStyle = 'rgba(240,244,254,0.92)';
  const name = (t: string, [x, z]: P, size: number, color: string) => {
    g.font = `650 ${size * px}px "Anek Latin Variable", "Anek Devanagari Variable", sans-serif`;
    g.lineWidth = size * px * 0.24;
    const [w, h, gap] = [g.measureText(t).width / 2, size * px * 0.56, size * px * 0.75];
    for (const [cx, cz] of [[x, z - gap - h / 2], [x, z + gap + h / 2], [x + w + gap, z], [x - w - gap, z]] as const) {
      const b: Box = [cx - w, cz - h, cx + w, cz + h];
      if (taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      taken.push(b);
      g.strokeText(t, cx, cz);
      g.fillStyle = color;
      g.fillText(t, cx, cz);
      return;
    }
  };
  for (const a of Object.values(AREAS)) name(a[i], NODES[a[2]], 13, '#2c3d78');
  name(['Taj Mahal', 'ताजमहल'][i]!, TAJ, 11.5, '#46538a');
  name(['Yamuna', 'यमुना'][i]!, [3.85, -3.4], 11.5, '#1c66b5');
  for (const h of Object.values(HOSPITALS)) if (h.node !== 'sr') name(h.name[i], NODES[h.node], 11, '#9e0e14');
}

/** `size` in pixels keeps place names off a pin that does not move. */
export interface Marker { at: P; el: ReactNode; z?: number; size?: [w: number, h: number] }

/** Flat map with anything pinned on it. Used for the owner's board, and wherever 3D is not available. */
export function FlatMap({ markers, ways = [], className = '', label, view = BOX }: { markers: Marker[]; ways?: { from: Node; to: Node; color: string }[]; className?: string; label: string; view?: typeof BOX }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lang = useLang();
  const pins = markers.filter((m) => m.size).map((m) => [m.at, m.size!] as const);
  const drawn = JSON.stringify([ways, view, pins]);
  useEffect(() => {
    const el = ref.current!;
    const draw = () => {
      const w = el.offsetWidth;
      const dpr = Math.min(devicePixelRatio, 3);
      el.width = w * dpr;
      el.height = el.offsetHeight * dpr;
      const g = el.getContext('2d')!;
      const s = (w / view.w) * dpr;
      g.setTransform(s, 0, 0, s, -view.x * s, -view.z * s);
      paint(g);
      for (const way of ways) {
        g.strokeStyle = way.color;
        g.lineWidth = 0.13;
        trace(g, smooth(route(way.from, way.to)));
        g.stroke();
      }
      const px = view.w / w;
      names(g, lang, px, pins.map(([[x, z], [pw, ph]]) => [x - (pw * px) / 2, z - (ph * px) / 2, x + (pw * px) / 2, z + (ph * px) / 2]));
    };
    void document.fonts.ready.then(draw);
    const o = new ResizeObserver(draw);
    o.observe(el);
    return () => o.disconnect();
    // `drawn` stands for ways, view and pins, which are new arrays on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, drawn]);
  return (
    <div className={`overflow-hidden ${className}`} style={{ aspectRatio: `${view.w} / ${view.h}` }} role="img" aria-label={label}>
      <canvas ref={ref} className="absolute inset-0 size-full" />
      {markers.map((m, i) => (
        <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-500 ease-linear" style={{ left: `${((m.at[0] - view.x) / view.w) * 100}%`, top: `${((m.at[1] - view.z) / view.h) * 100}%`, zIndex: m.z }}>{m.el}</div>
      ))}
    </div>
  );
}

export function SketchNote() {
  const L = useL();
  return <>{L('Map is a sketch. The van moves faster than real life in this demo.', 'नक्शा एक स्केच है। डेमो में वैन असली रफ़्तार से तेज़ चलती है।')}</>;
}
