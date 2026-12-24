import { useLayoutEffect, useRef, useState } from 'react';

/** One heartbeat, 0..1 in, about -0.3..1 out. The same curve the machines' own screens draw. */
const bump = (t: number, c: number, s: number, a: number) => a * Math.exp(-(((t - c) / s) ** 2));
const beat = (t: number) => bump(t, 0.24, 0.05, 0.16) + bump(t, 0.4, 0.022, -0.2) + bump(t, 0.47, 0.028, 1) + bump(t, 0.545, 0.024, -0.34) + bump(t, 0.76, 0.07, 0.26);

function useWidth<E extends Element>() {
  const ref = useRef<E>(null);
  const [w, setW] = useState(() => Math.min(window.innerWidth, 440));
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => setW(el.getBoundingClientRect().width || 1);
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}

const line = (from: number, to: number, y: (x: number) => number) => {
  let d = '';
  for (let x = from; x < to; x += 1.5) d += `L${x.toFixed(1)} ${y(x).toFixed(1)}`;
  return `${d}L${to.toFixed(1)} ${y(to).toFixed(1)}`;
};

/** The heartbeat line: beats behind you, flat ahead. `p` runs 0..1. */
export function Pulse({ p, tone = 'var(--color-blue)', rest = 'var(--color-line)', h = 26, gap = 46, label, head = true, className = '' }: { p: number; tone?: string; rest?: string; h?: number; gap?: number; label?: string; head?: boolean; className?: string }) {
  const [ref, w] = useWidth<SVGSVGElement>();
  const mid = h * 0.68;
  const at = Math.max(0, Math.min(1, p)) * w;
  const n = Math.max(1, Math.round(at / gap));
  const each = at / n;
  const y = (x: number) => (at < 14 ? mid : mid - beat((x % each) / each) * h * 0.6 * Math.min(1, each / 26));
  return (
    <svg ref={ref} width="100%" height={h} className={`block overflow-visible ${className}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d={`M${at} ${mid}H${w}`} stroke={rest} strokeWidth={2.5} strokeLinecap="round" />
      {at > 0 && <path d={`M0 ${mid}${line(0, at, y)}`} fill="none" stroke={tone} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} style={{ strokeDasharray: 1, animation: 'draw 0.9s var(--ease-out-expo) both' }} />}
      {head && p < 1 && <circle cx={Math.max(4, at)} cy={mid} r={4.5} fill={tone} stroke="#fff" strokeWidth={2} />}
    </svg>
  );
}

/** Lower edge of a colour field. The page rises into the colour as a heartbeat at each place given (0..1 across). */
export function PulseEdge({ beats, dots = [], color }: { beats: number[]; dots?: number[]; color: string }) {
  const [ref, w] = useWidth<SVGSVGElement>();
  const [base, wide] = [28, 84];
  const y = (x: number) => base - beats.reduce((s, b) => s + (Math.abs(x - b * w) < wide / 2 ? beat((x - b * w) / wide + 0.5) * 25 : 0), 0);
  return (
    <svg ref={ref} width="100%" height={38} className="block" aria-hidden>
      <path d={`M0 0V${base}${line(0, w, y)}V0Z`} fill={color} className="transition-[d] duration-500" />
      {dots.map((d) => (
        <circle key={d} cx={d * w} cy={base - 11} r={3.5} fill="#fff" opacity={0.55} />
      ))}
    </svg>
  );
}
