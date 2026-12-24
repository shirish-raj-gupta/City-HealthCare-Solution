import { clock, day, hourOf } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import { areaOf } from '../logic/jobs';
import type { Job } from '../logic/jobs';
import { Icon } from './icons';
import { Go, Still, TAG } from './kit';
import { CallFamily } from './parts';

/* The working day as one line, 7 in the morning to 10 at night. Each beat on a field's edge is a stop. */

const [FROM, TO] = [7, 22];
const place = (hour: number) => Math.min(0.94, Math.max(0.06, (hour - FROM) / (TO - FROM)));

/** Beats for the edge of a field, nudged apart so two stops at one hour still read as two. */
export function beatsOf(list: { at: number }[]) {
  const out: number[] = [];
  for (const p of list.map((j) => place(hourOf(j.at))).sort((a, b) => a - b)) out.push(Math.max(p, (out[out.length - 1] ?? -1) + 0.085));
  return out.filter((p) => p < 0.98);
}

export function DayLine() {
  const L = useL();
  const now = hourOf(Date.now());
  return (
    <div aria-hidden className="relative -mt-1.5 h-5">
      {([[8, L('8 AM', 'सुबह 8')], [12, '12'], [16, L('4 PM', 'शाम 4')], [20, L('8 PM', 'रात 8')]] as const).map(([h, t]) => Math.abs(now - h) > 0.9 && <span key={h} className="t-xs absolute -translate-x-1/2 text-soft" style={{ left: `${place(h) * 100}%` }}>{t}</span>)}
      {now > FROM && now < TO && <span className="absolute -top-2.5 grid -translate-x-1/2 justify-items-center" style={{ left: `${place(now) * 100}%` }}><span className="size-2.5 rounded-full bg-red ring-2 ring-page" /><span className="t-xs font-bold text-red-deep">{L(clock(Date.now()), clock(Date.now(), 'hi')).replace(/:\d\d/, '')}</span></span>}
    </div>
  );
}

const tone = (j: Job) => (j.t === 'trip' ? 'red' : j.t === 'order' ? 'plum' : 'blue');

/** A stop as one line: the time first, because that is what a crew looks for. */
export function Stop({ j, to = j.to, who }: { j: Job; to?: string; who?: string }) {
  const L = useL();
  const lang = useLang();
  const parts = clock(j.at, lang).split('\u00a0');
  const [time, half] = lang === 'hi' ? parts.reverse() : parts;
  return (
    <li className="relative flex items-center gap-3 p-3 not-first:border-t not-first:border-line has-[.stretch-link:active]:bg-blue-tint/60">
      <span className="w-13 flex-none text-center leading-none">{j.live ? <span className="t-h3 text-green">{L('Now', 'अभी')}</span> : <><span className="t-h3 block tabular-nums">{time}</span><span className="t-xs text-soft">{j.day ? day(j.day, lang) : half}</span></>}</span>
      <span className={`grid size-10 flex-none place-items-center rounded-xl ${TAG[tone(j)]}`}><Icon i={j.icon} size={21} live={j.live} /></span>
      <div className="min-w-0 flex-1"><Go to={to} className="t-h3 stretch-link block">{L(...j.title)}</Go><p className="t-sm text-soft">{L(...j.who)}, {L(...areaOf(j))}{who && <span className="block">{who}</span>}</p></div>
      <Icon i="next" size={20} className="text-soft" />
    </li>
  );
}

export const wayTo = (j: Pick<Job, 'area' | 'address'>) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${j.address ? `${j.address}, ` : ''}${j.area}, Agra`)}`;

/** The next stop, large enough to read at arm's length. */
export function NextStop({ j }: { j: Job }) {
  const L = useL();
  const lang = useLang();
  return (
    <div className="rounded-tile bg-white p-4">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <p className={`t-h3 ${j.live ? 'text-green' : 'text-plum'}`}>{j.live ? L('On the way now', 'अभी रास्ते में') : `${j.day ? `${day(j.day, lang)}, ` : ''}${clock(j.at, lang)}`}</p>
          <h2 className="t-h1 mt-1">{L(...j.title)}</h2>
          <p className="mt-1.5 leading-snug">{L(...j.who)}<span className="block text-soft">{j.address ? `${j.address}, ` : ''}{L(...areaOf(j))}</span></p>
        </div>
        <Still id={j.art} eager className="size-28 flex-none self-center" />
      </div>
      <div className="mt-4 flex gap-2">
        <Go to={j.to} className={`btn flex-1 ${j.t === 'trip' ? 'btn-red' : 'btn-plum'}`}>{j.live ? L('Continue', 'आगे बढ़ें') : L('Open this job', 'यह काम खोलें')}<Icon i="go" size={20} /></Go>
        <CallFamily who={j.who} className="icon-btn size-13 rounded-ctl bg-blue-tint text-blue-deep" label={L('Call the family', 'परिवार को फ़ोन')}><Icon i="phone" size={22} /></CallFamily>
        <a className="icon-btn size-13 rounded-ctl bg-blue-tint text-blue-deep" aria-label={L('Open the way in Maps', 'मैप में रास्ता खोलें')} href={wayTo(j)} target="_blank" rel="noreferrer"><Icon i="nav" size={22} /></a>
      </div>
    </div>
  );
}
