import { animate } from 'motion';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, PointerEvent as PE, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { act, useStore } from '../data/store';
import { bars, cheer, shrink, tap, thud } from '../lib/device';
import { dayNum, month, near, rupee, weekday } from '../lib/format';
import { pick, useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { PulseEdge } from './Pulse';
import { Still, art } from './Room';
import { Icon } from './icons';
import type { IconName } from './icons';

export type Tone = 'blue' | 'plum' | 'red' | 'navy' | 'night';
export const TONES: Record<Tone, string> = { blue: '#0556c9', plum: '#530457', red: '#c3141b', navy: '#0b1f5c', night: '#0a1845' };

/* ---------- Getting around ---------- */

const home = { family: '/home', team: '/team', owner: '/owner' } as const;
export const homeOf = (m: keyof typeof home) => home[m];
const going = (how: 'push' | 'back' | 'tab') => (document.documentElement.dataset.go = how);
window.addEventListener('popstate', () => going('back'), { capture: true });

export function useGo() {
  const nav = useNavigate();
  const { key } = useLocation();
  return {
    go: (to: string, how: 'push' | 'tab' = 'push', replace = false) => {
      going(how);
      void nav(to, { viewTransition: true, replace });
    },
    back: () => {
      going('back');
      if (key === 'default') void nav(home[useStore.getState().mode], { viewTransition: true, replace: true });
      else void nav(-1);
    },
  };
}

export function Go({ to, how = 'push', ...rest }: { to: string; how?: 'push' | 'tab' } & Omit<ComponentProps<typeof Link>, 'to'>) {
  return <Link {...rest} to={to} viewTransition draggable={false} onClick={(e) => { going(how); rest.onClick?.(e); }} />;
}

/* ---------- Page ---------- */

const places = new Map<string, readonly [x: number, y: number]>();

/** One scrolling screen with an optional fixed action bar. Remembers where you were when you come back. */
export function Screen({ children, head, foot, className = '' }: { children: ReactNode; /** Stays in place above the part that scrolls. */ head?: ReactNode; foot?: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const { key } = useLocation();
  useLayoutEffect(() => {
    const el = ref.current!;
    el.scrollTo(...(places.get(key) ?? [0, 0]));
    return () => void places.set(key, [el.scrollLeft, el.scrollTop]);
  }, [key]);
  return (
    <div className="absolute inset-0 flex flex-col">
      {head}
      <main ref={ref} className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-12 ${className}`}>{children}</main>
      {foot && <div className="z-10 bg-white px-4 pt-3 pb-[calc(0.75rem+var(--bottom))] shadow-[0_-1px_0_var(--color-line)]">{foot}</div>}
    </div>
  );
}

/** Colour field at the top of a screen. Its lower edge is the heartbeat line. */
export function Field({ tone, beats = [0.84], dots, children, className = '', figure }: { tone: Tone; beats?: number[]; dots?: number[]; children: ReactNode; className?: string; /** A person standing behind the heartbeat edge, on the right. */ figure?: ReactNode }) {
  useEffect(() => bars(true), []);
  return (
    <header className="relative text-white">
      <div className={`relative overflow-hidden pt-[var(--top)] ${className}`} style={{ background: TONES[tone] }}>{children}</div>
      <div className="-mt-px"><PulseEdge beats={beats} dots={dots} color={TONES[tone]} /></div>
      {figure && <div className="pointer-events-none absolute right-0 bottom-2.5 overflow-hidden">{figure}</div>}
    </header>
  );
}

export function Bar({ title, sub, trail, onBack }: { title?: string; sub?: string; trail?: ReactNode; onBack?: () => void }) {
  const L = useL();
  const { back } = useGo();
  return (
    <div className="flex min-h-14 items-center gap-1 px-1.5">
      <button type="button" className="icon-btn" aria-label={L('Back', 'वापस')} onClick={onBack ?? back}><Icon i="back" /></button>
      <div className="min-w-0 flex-1">
        {title && <h1 className="t-h2 truncate">{title}</h1>}
        {sub && <p className="t-sm truncate opacity-90">{sub}</p>}
      </div>
      {trail}
    </div>
  );
}

/** Back button of a screen whose top is a map. The phone's clock and battery turn dark there, so they stay readable. */
export function MapBack({ dark = false }: { dark?: boolean }) {
  const L = useL();
  const { back } = useGo();
  useEffect(() => bars(dark), [dark]);
  return <button type="button" className="icon-btn absolute top-[calc(0.5rem+var(--top))] left-2 bg-white text-navy shadow-float" aria-label={L('Back', 'वापस')} onClick={back}><Icon i="back" /></button>;
}

export const Section = ({ title, trail, children, className = '' }: { title?: string; trail?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`mt-7 px-4 first:mt-1 ${className}`}>
    {title && (
      <div className="mb-2.5 flex min-h-8 items-end justify-between gap-3">
        <h2 className="t-h2">{title}</h2>
        {trail}
      </div>
    )}
    {children}
  </section>
);

export const More = ({ to, children }: { to: string; children: ReactNode }) => (
  <Go to={to} className="-my-2 inline-flex min-h-11 items-center gap-0.5 font-semibold text-blue-deep">{children}<Icon i="next" size={18} /></Go>
);

/* ---------- Pieces ---------- */

export const TAG = { blue: 'bg-blue-tint text-blue-deep', plum: 'bg-plum-tint text-plum', red: 'bg-red-tint text-red-deep', green: 'bg-green-tint text-green', amber: 'bg-amber-tint text-amber', navy: 'bg-navy text-white' };
export const Tag = ({ tone, i, children, live }: { tone: keyof typeof TAG; i?: IconName; children: ReactNode; live?: string | number }) => (
  <span className={`tag ${TAG[tone]}`}>{i && <Icon i={i} size={15} live={live} />}{children}</span>
);

/** Money that rolls to its new value when a choice changes it. */
export function Money({ n, className = '' }: { n: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(n);
  useEffect(() => {
    const from = was.current;
    was.current = n;
    if (from === n || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ref.current!.textContent = rupee(n);
      return;
    }
    const a = animate(from, n, { duration: 0.45, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = rupee(v); } });
    return () => a.stop();
  }, [n]);
  return <span className={`tabular-nums ${className}`}><span className="sr-only">{rupee(n)}</span><span ref={ref} aria-hidden>{rupee(n)}</span></span>;
}

/** Pick one of a few. */
export function Choose<V extends string>({ value, onPick, items, label, tone = 'blue' }: { value: V; onPick: (v: V) => void; items: { v: V; name: string; sub?: string }[]; label: string; tone?: 'blue' | 'plum' | 'red' }) {
  const on = { blue: 'bg-blue text-white', plum: 'bg-plum text-white', red: 'bg-red text-white' }[tone];
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-2">
      {items.map((it) => (
        <button key={it.v} type="button" role="radio" aria-checked={value === it.v} onClick={() => { tap(); onPick(it.v); }} className={`min-h-14 cursor-pointer rounded-ctl py-2 text-center leading-tight font-bold transition-colors ${items.length > 3 ? 'px-1 text-[0.9375rem]' : 'px-2'} duration-200 ${value === it.v ? on : 'bg-white text-navy'}`}>
          {it.name}
          {it.sub && <span className={`mt-0.5 block text-[0.8125rem] font-medium ${value === it.v ? 'text-white' : 'text-soft'}`}>{it.sub}</span>}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99, label, text }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; text?: string }) {
  const L = useL();
  const btn = 'icon-btn bg-blue-tint text-blue-deep disabled:opacity-40';
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={btn} aria-label={L('Less', 'कम')} disabled={value <= min} onClick={() => { tap(); onChange(value - 1); }}><Icon i="minus" size={20} /></button>
      <output className="t-h3 min-w-16 text-center tabular-nums" aria-live="polite">{text ?? value}</output>
      <button type="button" className={btn} aria-label={L('More', 'ज़्यादा')} disabled={value >= max} onClick={() => { tap(); onChange(value + 1); }}><Icon i="plus" size={20} /></button>
    </div>
  );
}

export function Switch({ on, onFlip, label }: { on: boolean; onFlip: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => { tap(); onFlip(); }} className="relative grid h-12 w-15 flex-none cursor-pointer place-items-center">
      <span className={`flex h-8 w-13 items-center rounded-full p-1 transition-colors duration-200 ${on ? 'bg-green' : 'bg-[#8b98c4]'}`}>
        <span className={`grid size-6 place-items-center rounded-full bg-white text-green transition-transform duration-200 ease-(--ease-out-expo) ${on ? 'translate-x-5' : ''}`}>{on && <Icon i="check" size={15} weight={3} live />}</span>
      </span>
    </button>
  );
}

/** The next two weeks, one day each. */
export function Days({ value, onPick, from = 0, n = 14, tone = 'blue' }: { value: number; onPick: (d: number) => void; from?: number; n?: number; tone?: 'blue' | 'plum' | 'red' }) {
  const L = useL();
  const lang = useLang();
  const on = { blue: 'bg-blue text-white', plum: 'bg-plum text-white', red: 'bg-red text-white' }[tone];
  return (
    <div role="radiogroup" aria-label={L('Day', 'दिन')} className="scroll-x -mx-4 gap-2 px-4">
      {Array.from({ length: n }, (_, i) => i + from).map((d) => {
        const name = near(d);
        return (
          <button key={d} type="button" role="radio" aria-checked={value === d} onClick={() => { tap(); onPick(d); }} className={`min-h-19 min-w-16 flex-none cursor-pointer snap-start rounded-ctl px-2.5 py-2 text-center leading-tight transition-colors duration-200 ${value === d ? on : 'bg-white'}`}>
            <span className="block text-[0.8125rem] font-semibold">{name ? pick(lang, name) : weekday(d, lang)}</span>
            <span className="block text-[1.375rem] leading-tight font-extrabold [font-stretch:88%]">{dayNum(d)}</span>
            <span className="block text-[0.8125rem]">{month(d, lang)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Text({ label, hint, error, area, ...rest }: { label: string; hint?: string; error?: string; area?: boolean } & ComponentProps<'input'>) {
  const id = useId();
  const more = { id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-h` : undefined, className: `input ${area ? 'min-h-24 py-3' : ''}` };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {area ? <textarea {...(rest as unknown as ComponentProps<'textarea'>)} {...more} /> : <input {...rest} {...more} />}
      {(error || hint) && <p id={`${id}-h`} className={`t-sm mt-1.5 ${error ? 'font-semibold text-red-deep' : 'text-soft'}`}>{error ?? hint}</p>}
    </div>
  );
}

/** Speaks one thing plainly: what is missing, or what went well, and what to do. */
export const Say = ({ id, title, children, action }: { id: string; title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="flex flex-col items-center px-6 py-8 text-center">
    <Still id={id} className="h-32 w-40" />
    <h3 className="t-h2 mt-4">{title}</h3>
    {children && <p className="mt-1.5 text-soft">{children}</p>}
    {action && <div className="mt-5 w-full">{action}</div>}
  </div>
);

export const Notice = ({ tone = 'blue', i, children, action }: { tone?: 'blue' | 'amber' | 'red' | 'green' | 'plum'; i: IconName; children: ReactNode; action?: ReactNode }) => (
  <div className={`flex items-start gap-3 rounded-ctl p-3.5 ${TAG[tone]}`}>
    <Icon i={i} size={22} live className="mt-0.5" />
    <div className="min-w-0 flex-1 leading-snug font-medium">{children}{action && <div className="mt-2.5">{action}</div>}</div>
  </div>
);

/* ---------- Sheets ---------- */

export function Sheet({ open, onClose, title, children, foot }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; foot?: ReactNode }) {
  const L = useL();
  const ref = useRef<HTMLDialogElement>(null);
  const last = useRef<{ children: ReactNode; foot?: ReactNode; title?: string }>({ children: null });
  const from = useRef<number | undefined>(undefined);
  if (open) last.current = { children, foot, title };
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  const drag = (e: PE) => {
    const d = ref.current!;
    if (e.type === 'pointerdown') {
      from.current = e.clientY;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      d.style.transition = 'none';
    } else if (from.current !== undefined) {
      const by = Math.max(0, e.clientY - from.current);
      d.style.setProperty('--drag', `${by}px`);
      if (e.type === 'pointermove') return;
      from.current = undefined;
      d.style.transition = '';
      d.style.removeProperty('--drag');
      if (by > 90) onClose();
    }
  };
  const show = last.current;
  return (
    <dialog ref={ref} className="sheet" aria-label={show.title} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex max-h-[90dvh] flex-col rounded-t-[1.75rem] bg-page text-navy md:max-h-[44rem]">
        <div className="flex flex-none cursor-grab touch-none justify-center pt-2.5 pb-1.5" onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={drag}>
          <span className="h-1.5 w-11 rounded-full bg-[#b7c4e6]" />
        </div>
        <div className="flex flex-none items-center justify-between gap-2 pr-2 pl-5">
          <h2 className="t-h1 min-w-0 py-1">{show.title}</h2>
          <button type="button" className="icon-btn" aria-label={L('Close', 'बंद करें')} onClick={onClose}><Icon i="close" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-5">{show.children}</div>
        {show.foot ? <div className="flex-none bg-white px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-[0_-1px_0_var(--color-line)]">{show.foot}</div> : <div className="h-[env(safe-area-inset-bottom,0px)] flex-none" />}
      </div>
    </dialog>
  );
}

/* ---------- Doing things ---------- */

/** Asks once more in the same place instead of opening a box. */
export function Sure({ onDone, children, again, className = 'btn-line' }: { onDone: () => void; children: ReactNode; again: string; className?: string }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(t);
  }, [sure]);
  return <button type="button" className={`btn w-full ${sure ? 'btn-tint-red' : className}`} onClick={() => { tap(); if (sure) onDone(); setSure(!sure); }}>{sure ? again : children}</button>;
}

/** Hold to confirm, so a pocket cannot call an ambulance. Keyboards and screen readers just press it. */
export function Hold({ onDone, children, hint, className = 'btn-red' }: { onDone: () => void; children: ReactNode; hint: string; className?: string }) {
  const [held, setHeld] = useState(false);
  const timer = useRef<number>(undefined);
  const id = useId();
  const stop = () => {
    clearTimeout(timer.current);
    setHeld(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div>
      <button
        type="button"
        aria-describedby={id}
        className={`btn relative w-full touch-none overflow-hidden ${className}`}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={() => {
          tap();
          setHeld(true);
          timer.current = window.setTimeout(() => { thud(); setHeld(false); onDone(); }, 1100);
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onClick={(e) => { if (e.detail === 0) onDone(); }}
      >
        <span aria-hidden className="absolute inset-0 origin-left bg-black/30" style={{ transform: `scaleX(${held ? 1 : 0})`, transition: `transform ${held ? '1.1s linear' : '0.2s ease-out'}` }} />
        <span className="relative inline-flex items-center gap-2">{children}</span>
      </button>
      <p id={id} className="t-sm mt-2 text-center text-soft">{hint}</p>
    </div>
  );
}

export function Sign({ value, onSign, name }: { value?: string; onSign: (d?: string) => void; name: string }) {
  const L = useL();
  const ref = useRef<HTMLCanvasElement>(null);
  const pen = useRef(false);
  const ink = () => {
    const el = ref.current!;
    const g = el.getContext('2d')!;
    if (el.width !== el.offsetWidth * 2) {
      el.width = el.offsetWidth * 2;
      el.height = el.offsetHeight * 2;
      g.scale(2, 2);
    }
    Object.assign(g, { lineWidth: 2.6, lineCap: 'round', lineJoin: 'round', strokeStyle: '#0b1f5c', fillStyle: '#0b1f5c' });
    return g;
  };
  const at = (e: PE<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const wipe = () => {
    ref.current!.width = 0;
    onSign(undefined);
  };
  const type = () => {
    const g = ink();
    g.font = `italic 500 34px "Segoe Script", "Dancing Script", cursive`;
    g.fillText(name, 24, ref.current!.offsetHeight / 2 + 12, ref.current!.offsetWidth - 48);
    onSign(ref.current!.toDataURL());
  };
  return (
    <div>
      <div className="relative rounded-ctl bg-white shadow-[inset_0_0_0_1.5px_var(--color-line)]">
        <canvas
          ref={ref}
          className="block h-40 w-full touch-none rounded-ctl"
          aria-label={L('Signature box', 'साइन की जगह')}
          role="img"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pen.current = true; const g = ink(); g.beginPath(); g.moveTo(...at(e)); }}
          onPointerMove={(e) => { if (!pen.current) return; const g = ink(); g.lineTo(...at(e)); g.stroke(); }}
          onPointerUp={() => { pen.current = false; onSign(ref.current!.toDataURL()); }}
        />
        {!value && <p className="pointer-events-none absolute inset-x-0 bottom-9 mx-6 border-t-2 border-dashed border-line pt-2 text-center text-soft">{L('Sign here with your finger', 'यहाँ उँगली से साइन करें')}</p>}
      </div>
      <div className="mt-1 flex justify-between">
        <button type="button" className="min-h-11 px-2 font-semibold text-blue-deep" onClick={type}>{L('Type my name instead', 'नाम टाइप करके साइन करें')}</button>
        {value && <button type="button" className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-red-deep" onClick={wipe}><Icon i="undo" size={18} />{L('Clear', 'मिटाएँ')}</button>}
      </div>
    </div>
  );
}

/** A drawn stand-in, so the demo can go on without a camera. */
function samplePhoto(text: string) {
  const el = document.createElement('canvas');
  el.width = 440;
  el.height = 320;
  const g = el.getContext('2d')!;
  g.fillStyle = '#e2eafc';
  g.fillRect(0, 0, 440, 320);
  g.fillStyle = '#0556c9';
  g.fillRect(0, 0, 440, 60);
  g.fillStyle = '#b9c9ee';
  g.fillRect(32, 90, 120, 150);
  for (const [y, w] of [[100, 210], [138, 170], [176, 196], [214, 130]] as const) g.fillRect(184, y, w, 18);
  g.fillStyle = '#fff';
  g.font = '800 30px "Anek Latin Variable", sans-serif';
  g.fillText(text, 30, 42);
  return el.toDataURL('image/jpeg', 0.7);
}

export function Photo({ value, onPhoto, label, hint, sample, i = 'camera' }: { value?: string; onPhoto: (d?: string) => void; label: string; hint?: string; sample: string; i?: IconName }) {
  const L = useL();
  const [bad, setBad] = useState(false);
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      onPhoto(await shrink(f));
      setBad(false);
      cheer();
    } catch {
      setBad(true);
    }
  };
  if (value !== undefined)
    return (
      <div className="flex items-center gap-3 rounded-ctl bg-white p-2.5">
        {value ? <img src={value} alt="" className="up h-16 w-22 flex-none rounded-xl object-cover" /> : <span className="grid h-16 w-22 place-items-center rounded-xl bg-green-tint text-green"><Icon i="image" /></span>}
        <p className="flex min-w-0 flex-1 items-center gap-1.5 font-semibold text-green"><Icon i="done" size={21} live />{L('Photo added', 'फ़ोटो जुड़ गई')}</p>
        <button type="button" className="icon-btn text-soft" aria-label={L('Remove photo', 'फ़ोटो हटाएँ')} onClick={() => onPhoto(undefined)}><Icon i="bin" size={21} /></button>
      </div>
    );
  return (
    <div>
      <label className="flex min-h-18 cursor-pointer items-center gap-3 rounded-ctl border-2 border-dashed border-[#a9b9e4] bg-white p-3 active:bg-blue-tint has-focus-visible:outline-3 has-focus-visible:outline-yellow">
        <span className="grid size-12 flex-none place-items-center rounded-xl bg-blue-tint text-blue-deep"><Icon i={i} /></span>
        <span className="min-w-0 flex-1 leading-tight"><span className="block font-semibold">{label}</span>{hint && <span className="t-sm text-soft">{hint}</span>}</span>
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={read} />
      </label>
      {bad && <p className="t-sm mt-1.5 font-semibold text-red-deep" role="alert">{L('That file is not a photo. Try another one.', 'यह फ़ोटो नहीं है। दूसरी चुनें।')}</p>}
      <button type="button" className="min-h-11 px-1 font-semibold text-blue-deep" onClick={() => onPhoto(samplePhoto(sample))}>{L('No camera now? Use a sample', 'कैमरा नहीं है? नमूना लगाएँ')}</button>
    </div>
  );
}

/* ---------- Messages from the app ---------- */

/** Shows and hides a popover with whatever it last held. */
function usePop(on: boolean, key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (on) {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } else if (el.matches(':popover-open')) el.hidePopover();
  }, [on, key]);
  return ref;
}

export function Snack() {
  const L = useL();
  const flash = useStore((s) => s.flash);
  const last = useRef(flash);
  if (flash) last.current = flash;
  const ref = usePop(!!flash, flash?.id);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(act.quiet, flash.undo ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [flash]);
  const f = last.current;
  return (
    <div ref={ref} popover="manual" role="status" className="float bg-transparent [--from:120%]" style={{ inset: 'auto 0 calc(6.25rem + env(safe-area-inset-bottom, 0px))' }}>
      <div className="flex min-h-13 items-center gap-3 rounded-ctl bg-navy py-1.5 pr-1.5 pl-4 text-white shadow-float">
        <Icon i="done" size={21} live={f?.id} className="text-yellow" />
        <span className="min-w-0 flex-1 leading-snug font-medium">{f && L(...f.text)}</span>
        {f?.undo && <button type="button" className="min-h-11 rounded-xl px-3.5 font-bold text-yellow active:bg-white/10" onClick={() => { f.undo!(); act.quiet(); }}>{L('Undo', 'वापस लें')}</button>}
      </div>
    </div>
  );
}

const FROM: Record<'family' | 'team' | 'owner', T2> = { family: ['On the family’s phone', 'परिवार के फ़ोन पर'], team: ['On the team’s phone', 'टीम के फ़ोन पर'], owner: ['On the owner’s phone', 'दुकान मालिक के फ़ोन पर'] };

/** A message arriving at the top. Messages for another person's phone say whose, and open that side of the app. */
export function HeadsUp() {
  const L = useL();
  const { go } = useGo();
  const note = useStore((s) => s.headsUp);
  const mode = useStore((s) => s.mode);
  const last = useRef(note);
  if (note) last.current = note;
  const ref = usePop(!!note, note?.id);
  useEffect(() => {
    if (!note) return;
    if (note.to === mode) cheer();
    const t = setTimeout(act.dismiss, 5200);
    return () => clearTimeout(t);
    // Only a new note restarts the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  const m = last.current;
  const open = () => {
    act.dismiss();
    if (!m) return;
    if (m.to !== mode) act.mode(m.to);
    go(m.link ?? home[m.to], m.to === mode ? 'push' : 'tab');
  };
  return (
    <div ref={ref} popover="manual" role="status" className="float bg-transparent [--from:-130%]" style={{ inset: 'calc(0.625rem + env(safe-area-inset-top, 0px)) 0 auto' }}>
      {m && (
        <button type="button" onClick={open} className="flex w-full cursor-pointer items-center gap-3 rounded-[1.25rem] bg-white p-3 text-left text-navy shadow-float">
          <span className={`grid size-11 flex-none place-items-center rounded-xl ${m.icon === 'ambulance' || m.icon === 'alarm' ? 'bg-red text-white' : m.icon === 'heart' || m.icon === 'notes' ? 'bg-plum text-white' : 'bg-blue text-white'}`}><Icon i={m.icon as IconName} live={m.id} /></span>
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block font-bold">{L(...m.title)}</span>
            <span className="t-sm line-clamp-2">{L(...m.body)}</span>
            {m.to !== mode && <span className="mt-0.5 block text-[0.8125rem] font-semibold text-soft">{L(...FROM[m.to])}</span>}
          </span>
          <Icon i="next" size={20} className="text-soft" />
        </button>
      )}
    </div>
  );
}

export { Still, art };
