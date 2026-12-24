import { useState } from 'react';
import { MACHINES, SERVICES, optionOf } from '../data/catalog';
import type { KindId } from '../data/catalog';
import { act, monthPrice, useStore } from '../data/store';
import type { Choice } from '../data/store';
import { tap } from '../lib/device';
import { rupee } from '../lib/format';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { onDuty } from '../logic/rules';
import { Room } from '../ui/Room';
import type { RoomThing } from '../ui/Room';
import { Icon } from '../ui/icons';
import { Bar, Field, Money, Screen, Still, Switch, useGo } from '../ui/kit';
import { roomTitle } from './Home';

type Thing = Exclude<KindId, 'anesthesia'>;
const THINGS: Thing[] = ['bed', 'concentrator', 'monitor', 'bipap', 'suction', 'pump', 'ventilator', 'nebulizer', 'cylinder', 'wheelchair'];

const SETS: { id: string; name: T2; kinds: Thing[]; nurse?: true }[] = [
  { id: 'surgery', name: ['After surgery', 'ऑपरेशन के बाद'], kinds: ['bed', 'monitor', 'wheelchair'], nurse: true },
  { id: 'breath', name: ['Trouble breathing', 'साँस की तकलीफ़'], kinds: ['bed', 'concentrator', 'bipap', 'nebulizer'] },
  { id: 'icu', name: ['Full ICU', 'पूरा आईसीयू'], kinds: ['bed', 'concentrator', 'monitor', 'suction', 'pump', 'ventilator'], nurse: true },
  { id: 'elder', name: ['Parents at home', 'घर पर माता-पिता'], kinds: ['bed', 'wheelchair', 'cylinder'] },
];

/** The room as a shopping list: switch a machine on and it lands on the floor. */
export function Icu() {
  const L = useL();
  const { go } = useGo();
  const s = useStore();
  const live = s.rentals.filter((r) => r.mine && r.status !== 'done');
  const mine = new Set(live.map((r) => r.kind));
  const hasNurse = s.care.some((c) => c.mine && c.staff && onDuty([c], c.staff, 0));
  const start = s.basket.filter((b) => !mine.has(b.kind) && b.kind !== 'anesthesia').map((b) => b.kind as Thing);
  const [on, setOn] = useState<Thing[]>(start);
  const [nurse, setNurse] = useState(() => !hasNurse && new URLSearchParams(location.hash.split('?')[1]).has('nurse'));

  const flip = (k: Thing) => setOn((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const use = (kinds: Thing[], withNurse?: boolean) => {
    tap();
    setOn(kinds.filter((k) => !mine.has(k)));
    setNurse(!!withNurse && !hasNurse);
  };
  const set = SETS.find((x) => x.kinds.every((k) => mine.has(k) || on.includes(k)) && on.every((k) => x.kinds.includes(k)) && (nurse || hasNurse || !x.nurse) && on.length > 0);
  const items: Choice[] = on.map((kind) => ({ kind, option: MACHINES[kind].options[0]!.id }));
  const rent = items.reduce((t, i) => t + monthPrice(s, i.kind, i.option), 0);
  const deposit = items.reduce((t, i) => t + optionOf(i.kind, i.option).deposit, 0);
  const daily = SERVICES.nurse.price['12d']!;
  const room: { id: RoomThing }[] = [...THINGS.filter((k) => mine.has(k) || on.includes(k)), ...(nurse || hasNurse ? (['nurse'] as const) : [])].map((id) => ({ id }));
  const n = on.length + Number(nurse);

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="z-10 flex-none">
        <Field tone="blue" beats={[0.86]} className="h-[calc(16.5rem+var(--top))]">
          <Bar title={L('Home ICU', 'घर पर आईसीयू')} sub={L(...roomTitle(s.patient.call))} trail={n > 0 ? <button type="button" className="min-h-11 px-3 font-semibold" onClick={() => { setOn([]); setNurse(false); }}>{L('Clear', 'हटाएँ')}</button> : undefined} />
          <Room items={room} label={L('Your room with the machines you chose', 'चुनी हुई मशीनों के साथ आपका कमरा')} className="mx-auto -mt-1 w-[15.5rem]" />
        </Field>
      </div>
      <div className="relative min-h-0 flex-1">
        <Screen
          foot={
            <div className="flex items-center gap-4">
              <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
                {n ? <><span className="t-h1"><Money n={rent} /></span><span className="t-sm"> {L('a month', 'महीना')}</span></> : <span className="t-h3">{L('Switch on what the doctor asked for', 'डॉक्टर ने जो कहा, उसे चालू करें')}</span>}
                <span className={`t-sm block text-soft ${n ? '' : 'hidden'}`}>{nurse ? L(`and nurse ${rupee(daily)} a day`, `और नर्स ${rupee(daily)} रोज़`) : L(`and ${rupee(deposit)} deposit`, `और ${rupee(deposit)} जमा राशि`)}</span>
              </p>
              <button type="button" className={`btn min-w-36 btn-blue ${n ? '' : 'hidden'}`} onClick={() => { if (!on.length) return go('/care/nurse'); act.basket(items); go(`/book?plan=m1${nurse ? '&nurse=1' : ''}`); }}>{n > 1 ? L(`Book all ${n}`, `सभी ${n} बुक करें`) : L('Book', 'बुक करें')}<Icon i="go" size={20} /></button>
            </div>
          }
        >
          <div className="scroll-x gap-2 px-4 pb-3">
            {SETS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={set?.id === x.id} onClick={() => use(x.kinds, x.nurse)}>{L(...x.name)}</button>)}
          </div>
          <ul className="mx-4 overflow-hidden rounded-tile bg-white">
            {THINGS.map((k) => {
              const m = MACHINES[k];
              const have = mine.has(k);
              return (
                <li key={k} className="flex items-center gap-3 py-2 pr-2 pl-3 not-first:border-t not-first:border-line">
                  <Still id={k} className="size-14 flex-none" />
                  <div className="min-w-0 flex-1"><p className="t-h3">{L(...m.name)}</p><p className="t-sm text-soft">{have ? (live.some((r) => r.kind === k && r.status === 'here') ? L('Already with you', 'आपके पास है') : L('Already booked', 'बुक हो चुकी है')) : `${rupee(monthPrice(s, k, m.options[0]!.id))} ${L('a month', 'महीना')}`}</p></div>
                  {have ? <Icon i="done" className="mr-3.5 text-green" /> : <Switch on={on.includes(k)} onFlip={() => flip(k)} label={L(...m.name)} />}
                </li>
              );
            })}
            <li className="flex items-center gap-3 border-t border-line py-2 pr-2 pl-3">
              <Still id="nurse" className="size-14 flex-none" />
              <div className="min-w-0 flex-1"><p className="t-h3">{L('Nurse, 12 hours', 'नर्स, 12 घंटे')}</p><p className="t-sm text-soft">{hasNurse ? L('On duty now', 'अभी ड्यूटी पर') : `${rupee(daily)} ${L('a day', 'रोज़')}`}</p></div>
              {hasNurse ? <Icon i="done" className="mr-3.5 text-green" /> : <Switch on={nurse} onFlip={() => setNurse(!nurse)} label={L('Nurse', 'नर्स')} />}
            </li>
          </ul>
          <p className="t-sm mx-5 mt-4 text-soft">{L('Please choose with your doctor. We set up the machines, and your doctor decides how they run.', 'डॉक्टर से पूछकर चुनें। मशीन हम लगाते हैं, कैसे चलेगी यह डॉक्टर तय करते हैं।')}</p>
        </Screen>
      </div>
    </div>
  );
}
