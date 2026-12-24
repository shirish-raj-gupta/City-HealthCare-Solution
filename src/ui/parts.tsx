import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AREAS } from '../data/agra';
import type { Area } from '../data/agra';
import { SHOP } from '../data/catalog';
import { NEHA } from '../data/seed';
import { act, say, useStore } from '../data/store';
import type { StaffId } from '../data/types';
import { callLink, hush, speak, tap, waLink } from '../lib/device';
import { atHour, hourOf } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { Icon } from './icons';
import type { IconName } from './icons';
import { Go, Money, Still, Stepper, Switch, TAG, Text } from './kit';

/* ---------- Lists ---------- */

export const List = ({ children, className = '' }: { children: ReactNode; className?: string }) => <ul className={`overflow-hidden rounded-tile bg-white ${className}`}>{children}</ul>;

interface RowProps { art?: string; i?: IconName; face?: StaffId; tone?: keyof typeof TAG; live?: string | number | boolean; to?: string; onTap?: () => void; title: ReactNode; sub?: ReactNode; trail?: ReactNode; children?: ReactNode; label?: string }

/** One line in a list: a picture, what it is, and what can be done. The whole line is the target. */
export function Row({ art, i, face, tone = 'blue', live, to, onTap, title, sub, trail, children, label }: RowProps) {
  return (
    <li className="relative flex items-center gap-3 p-3 not-first:border-t not-first:border-line has-[.stretch-link:active]:bg-blue-tint/60">
      {art && <Still id={art} className="size-15 flex-none" />}
      {face && <Face id={face} />}
      {i && <span className={`grid size-11 flex-none place-items-center rounded-xl ${TAG[tone]}`}><Icon i={i} live={live} /></span>}
      <div className="min-w-0 flex-1">
        {to ? <Go to={to} aria-label={label} className="t-h3 stretch-link block">{title}</Go> : onTap ? <button type="button" aria-label={label} onClick={onTap} className="t-h3 stretch-link block w-full cursor-pointer text-left">{title}</button> : <p className="t-h3">{title}</p>}
        {sub && <div className="t-sm text-soft">{sub}</div>}
        {children}
      </div>
      {trail === undefined && (to || onTap) ? <Icon i="next" size={20} className="text-soft" /> : trail}
    </li>
  );
}

/** Names on the left, values on the right. */
export const Facts = ({ rows, className = '' }: { rows: ([name: string, value: ReactNode] | false | undefined)[]; className?: string }) => (
  <dl className={`rounded-tile bg-white px-4 py-1.5 ${className}`}>
    {rows.filter((r) => !!r).map(([k, v]) => (
      <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 not-first:border-t not-first:border-line">
        <dt className="text-soft">{k}</dt>
        <dd className="text-right font-semibold">{v}</dd>
      </div>
    ))}
  </dl>
);

export function Bill({ lines, total, note }: { lines: ([name: string, amount: number, small?: string] | false)[]; total: string; note?: string }) {
  const rows = lines.filter((l) => !!l);
  const L = useL();
  return (
    <div className="rounded-tile bg-white px-4 py-2">
      {rows.map(([name, n, small]) => (
        <div key={name} className="flex items-baseline justify-between gap-4 py-2">
          <span className="leading-snug">{name}{small && <span className="t-sm block text-soft">{small}</span>}</span>
          <span className="flex-none font-semibold">{n ? <Money n={n} /> : L('Included', 'शामिल')}</span>
        </div>
      ))}
      <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-navy pt-2.5 pb-1.5"><span className="t-h3">{total}</span><Money n={rows.reduce((s, l) => s + l[1], 0)} className="t-h1" /></div>
      {note && <p className="t-sm pb-2 text-soft">{note}</p>}
    </div>
  );
}

/* ---------- People ---------- */

export const Face = ({ id, className = 'size-13' }: { id: StaffId; className?: string }) => (
  <span className={`grid flex-none place-items-end overflow-hidden rounded-full bg-plum-tint ${className}`}><Still id={id} className="mx-auto size-[88%]" /></span>
);

/** Everyone in the sample shop is reached on the shop's own numbers. */
export function Contact({ text, light, name }: { text: string; light?: boolean; name?: string }) {
  const L = useL();
  const look = light ? 'bg-white/16 text-white active:bg-white/28' : 'btn-tint';
  return (
    <div className="grid grid-cols-2 gap-2">
      <a className={`btn btn-sm ${look}`} href={callLink(SHOP.phones[0])}><Icon i="phone" size={19} />{name ? L(`Call ${name}`, `${name} को फ़ोन`) : L('Call', 'फ़ोन करें')}</a>
      <a className={`btn btn-sm ${look}`} href={waLink(text, SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" size={19} />WhatsApp</a>
    </div>
  );
}

/** Rings the family. The sample ones have no number, so the app says that instead of ringing a stranger. */
export function CallFamily({ who, className, children, label }: { who: T2; className: string; children: ReactNode; label?: string }) {
  const phone = useStore((s) => s.address.phone);
  if (who[0] === NEHA[0] && phone) return <a className={className} aria-label={label} href={callLink(phone)}>{children}</a>;
  return <button type="button" className={className} aria-label={label} onClick={() => { tap(); say([`${who[0]} is a sample family, so there is no number to call`, `${who[1]} नमूना परिवार है, इसलिए कोई नंबर नहीं है`]); }}>{children}</button>;
}

/** Call or write to a family. WhatsApp asks whom to send it to when there is no number. */
export function Reach({ who, text }: { who: T2; text: string }) {
  const L = useL();
  const phone = useStore((s) => s.address.phone);
  return (
    <div className="grid grid-cols-2 gap-2">
      <CallFamily who={who} className="btn btn-sm btn-tint"><Icon i="phone" size={19} />{L('Call', 'फ़ोन करें')}</CallFamily>
      <a className="btn btn-sm btn-tint" href={waLink(text, who[0] === NEHA[0] && phone ? phone : undefined)} target="_blank" rel="noreferrer"><Icon i="chat" size={19} />WhatsApp</a>
    </div>
  );
}

/* ---------- Steps, read out loud ---------- */

export function Listen({ text }: { text: string }) {
  const L = useL();
  const lang = useLang();
  const [on, setOn] = useState(false);
  useEffect(() => hush, []);
  return (
    <button type="button" aria-pressed={on} className="chip min-h-11 bg-blue-tint text-blue-deep" onClick={() => {
      tap();
      if (on) { hush(); return setOn(false); }
      setOn(true);
      void speak(text, lang).then(() => setOn(false));
    }}>
      <Icon i={on ? 'stop' : 'speak'} size={19} live={on} />{on ? L('Stop', 'रोकें') : L('Listen', 'सुनें')}
    </button>
  );
}

export function Steps({ steps, className = '' }: { steps: T2[]; className?: string }) {
  const L = useL();
  return (
    <ol className={`rounded-tile bg-white px-4 py-1.5 ${className}`}>
      {steps.map((s, i) => (
        <li key={s[0]} className="flex gap-3.5 py-3 not-first:border-t not-first:border-line">
          <span aria-hidden className="t-h1 w-5 flex-none text-center leading-none text-blue">{i + 1}</span>
          <span className="leading-snug">{L(...s)}</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Where and when ---------- */

export function Select<V extends string>({ label, value, onPick, items }: { label: string; value: V; onPick: (v: V) => void; items: { v: V; name: string }[] }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      <span className="relative block">
        <select className="input appearance-none pr-11 font-semibold" value={value} onChange={(e) => onPick(e.target.value as V)}>{items.map((x) => <option key={x.v} value={x.v}>{x.name}</option>)}</select>
        <Icon i="down" size={21} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-soft" />
      </span>
    </label>
  );
}

const FLOOR: T2[] = [['Ground', 'नीचे'], ['1st', 'पहली'], ['2nd', 'दूसरी'], ['3rd', 'तीसरी']];
export const floorName = (n: number): T2 => FLOOR[n] ?? [`${n}th`, `${n}वीं`];

/** The family's saved address. `floors` when something heavy, or a patient, has to go up or down. */
export function Where({ floors, bad }: { floors?: boolean; bad?: boolean }) {
  const L = useL();
  const a = useStore((s) => s.address);
  return (
    <div className="space-y-3.5">
      <Select<Area> label={L('Area in Agra', 'आगरा में इलाका')} value={a.area} onPick={(area) => act.address({ area })} items={(Object.keys(AREAS) as Area[]).map((v) => ({ v, name: L(AREAS[v][0], AREAS[v][1]) }))} />
      <Text label={L('House and street', 'मकान और गली')} value={a.line} onChange={(e) => act.address({ line: e.target.value })} autoComplete="street-address" error={bad && !a.line.trim() ? L('Write the house number and street.', 'मकान नंबर और गली लिखें।') : undefined} />
      {floors && (
        <div className="rounded-ctl bg-white py-1.5 pr-1.5 pl-4">
          <div className="flex items-center justify-between gap-2"><span className="font-semibold">{L('Floor', 'मंज़िल')}</span><Stepper label={L('Floor', 'मंज़िल')} value={a.floor} onChange={(floor) => act.address({ floor })} max={12} text={L(...floorName(a.floor))} /></div>
          {a.floor > 0 && <div className="up flex items-center justify-between gap-2 border-t border-line"><span className="font-semibold">{L('There is a lift', 'लिफ़्ट है')}</span><Switch on={a.lift} onFlip={() => act.address({ lift: !a.lift })} label={L('There is a lift', 'लिफ़्ट है')} /></div>}
        </div>
      )}
    </div>
  );
}

export interface Slot { from: number; to: number; name: T2 }
export const SLOTS: Slot[] = [
  { from: 9, to: 12, name: ['9 AM to 12', 'सुबह 9 से 12'] },
  { from: 12, to: 16, name: ['12 to 4 PM', 'दोपहर 12 से 4'] },
  { from: 16, to: 20, name: ['4 to 8 PM', 'शाम 4 से 8'] },
  { from: 20, to: 22, name: ['8 to 10 PM', 'रात 8 से 10'] },
];
/** A slot is stored by its English name. */
export const slotName = (slot = ''): T2 => SLOTS.find((s) => s.name[0] === slot)?.name ?? [slot, slot];
/** Slots with at least an hour left. */
export const slotsOn = (day: number) => SLOTS.filter((s) => day > 0 || s.to - hourOf(Date.now()) >= 1);
export const firstDay = () => (slotsOn(0).length ? 0 : 1);
export const slotAt = (day: number, s: Slot) => Math.max(atHour(day, s.from), Math.ceil((Date.now() + 45 * 60_000) / 900_000) * 900_000);

export function Slots({ day, value, onPick }: { day: number; value: Slot; onPick: (s: Slot) => void }) {
  const L = useL();
  return (
    <div role="radiogroup" aria-label={L('Time', 'समय')} className="grid grid-cols-2 gap-2">
      {slotsOn(day).map((s) => <button key={s.from} type="button" role="radio" aria-checked={value.from === s.from} onClick={() => { tap(); onPick(s); }} className="chip min-h-12 justify-center rounded-ctl px-2">{L(...s.name)}</button>)}
    </div>
  );
}

/* ---------- Things on the move ---------- */

/** The time, refreshed often enough for a moving van. */
export function useNow(every = 500) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

/** Minutes a real van would still need for this trip. */
export const minutesLeft = (km: number, p: number) => Math.max(1, Math.ceil(km * 3 * (1 - p)));
export const mins = (n: number): T2 => [n === 1 ? '1 minute' : `${n} minutes`, `${n} मिनट`];
