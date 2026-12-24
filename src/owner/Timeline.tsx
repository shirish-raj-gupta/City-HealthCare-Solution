import type { ReactNode } from 'react';
import { dayNum, weekday } from '../lib/format';
import { useLang } from '../lib/i18n';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Go } from '../ui/kit';

/* A board of days. Names stay on the left, dates stay on top, and each booking is a bar across its days.
   It lives inside a screen that scrolls both ways. */

export interface Board { /** First day shown, counted from today. */ from: number; n: number; /** Pixels for one day, and for the names. */ w: number; name: number }
export const wide = (b: Board) => b.name + b.n * b.w;

export function Dates({ b }: { b: Board }) {
  const lang = useLang();
  return (
    <div aria-hidden className="sticky top-0 z-20 flex bg-page" style={{ width: wide(b) }}>
      <div className="sticky left-0 z-10 flex-none bg-page" style={{ width: b.name }} />
      {Array.from({ length: b.n }, (_, i) => i + b.from).map((d) => (
        <div key={d} className="flex-none pt-1 pb-1.5 text-center leading-none" style={{ width: b.w }}>
          <span className={`t-xs block ${d ? 'text-soft' : 'font-bold'}`}>{weekday(d, lang)}</span>
          <span className={`mx-auto mt-1 grid h-7 w-8 place-items-center rounded-full font-bold tabular-nums ${d ? '' : 'bg-navy text-white'}`}>{dayNum(d)}</span>
        </div>
      ))}
    </div>
  );
}

export function Lane({ b, name, h = 48, children }: { b: Board; name: ReactNode; h?: number; children?: ReactNode }) {
  return (
    <li className="flex" style={{ width: wide(b), height: h }}>
      <div className="sticky left-0 z-10 flex flex-none items-center bg-page" style={{ width: b.name }}>{name}</div>
      <div className="relative flex-none border-t border-line" style={{ width: b.n * b.w, backgroundImage: 'linear-gradient(to right, var(--color-line) 1px, transparent 1px)', backgroundSize: `${b.w}px 100%` }}>
        <span aria-hidden className="absolute inset-y-0 bg-blue-tint" style={{ left: -b.from * b.w, width: b.w }} />
        {children}
      </div>
    </li>
  );
}

let pen: CanvasRenderingContext2D | null = null;
const measure = (t: string) => {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return t.length * 8;
  pen.font = '700 15px "Anek Latin Variable", "Anek Devanagari Variable", sans-serif';
  return pen.measureText(t).width;
};

/** One booking. Its name sits in the bar, or right after it when the bar is too short, and stays in view while you scroll. */
export function Strip({ b, start, end, look, i, live, text, label, to, onTap, tight }: { b: Board; start: number; end: number; look: string; i?: IconName; live?: boolean; text: string; label: string; to?: string; onTap?: () => void; /** Cut a long name instead of letting it run on. */ tight?: boolean }) {
  const [a, z] = [Math.max(start, b.from), Math.min(end, b.from + b.n - 1)];
  if (z < a) return null;
  const w = (z - a + 1) * b.w - 2;
  const inside = tight || measure(text) + (i ? 24 : 0) + 18 <= w;
  const body = (
    <>
      <span className={`flex h-9 flex-none items-center overflow-clip px-2 ${look} ${start < b.from ? 'rounded-r-xl' : end > z ? 'rounded-l-xl' : 'rounded-xl'}`} style={{ width: w }}>
        <span className={`sticky flex min-w-0 items-center gap-1.5 whitespace-nowrap`} style={{ left: b.name + 8 }}>{i && <Icon i={i} size={17} live={live} />}{inside && <span className="truncate">{text}</span>}</span>
      </span>
      {!inside && <span className="pl-1.5 whitespace-nowrap">{text}</span>}
    </>
  );
  const box = { className: 'absolute inset-y-0 flex cursor-pointer items-center text-[0.9375rem] leading-tight font-bold active:opacity-75', style: { left: (a - b.from) * b.w + 1 }, 'aria-label': label };
  return to ? <Go to={to} {...box}>{body}</Go> : <button type="button" onClick={onTap} {...box}>{body}</button>;
}
