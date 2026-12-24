import { useState } from 'react';
import type { ReactNode } from 'react';
import { AREAS } from '../data/agra';
import { MACHINES, PLANS } from '../data/catalog';
import { STAFF, TEAM, VEHICLES } from '../data/seed';
import { act, bareName, say, useStore } from '../data/store';
import type { Order, Rental, StaffId, Trip } from '../data/types';
import { cheer, tap } from '../lib/device';
import { clock, day, low } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { jobs } from '../logic/jobs';
import { freeUnits, isLate, unitLabel } from '../logic/rules';
import { Icon } from '../ui/icons';
import { Days, Notice, Sheet } from '../ui/kit';
import { Face, SLOTS, Slots, firstDay, slotAt, slotsOn } from '../ui/parts';
import type { Slot } from '../ui/parts';

/* Sheets where the owner decides who and what. Used from Today, the calendar and dispatch. */

export const CREW = STAFF.filter((id) => TEAM[id].role === 'delivery' || TEAM[id].role === 'driver');

/** One person to choose, with a plain reason when they cannot go. */
export function Person({ id, on, onPick, note, bad }: { id: StaffId; on?: boolean; onPick: () => void; note: ReactNode; bad?: boolean }) {
  const L = useL();
  return (
    <button type="button" role="radio" aria-checked={!!on} aria-disabled={bad} onClick={() => { if (bad) return; tap(); onPick(); }} className={`flex w-full items-center gap-3 rounded-ctl p-2.5 text-left transition-colors ${on ? 'bg-blue text-white' : bad ? 'bg-page' : 'cursor-pointer bg-white'}`}>
      <Face id={id} className={`size-12 ${bad ? 'opacity-50 grayscale' : ''}`} />
      <span className="min-w-0 flex-1 leading-snug"><span className="t-h3 block">{L(...TEAM[id].name)}</span><span className={`t-sm ${on ? '' : bad ? 'font-semibold text-red-deep' : 'text-soft'}`}>{note}</span></span>
      {on && <Icon i="done" live />}
    </button>
  );
}

const useLoad = () => {
  const L = useL();
  const s = useStore();
  return (id: StaffId) => {
    const n = jobs(s, id).filter((j) => j.day <= 0).length;
    return s.blocked.includes(id) ? L('App access is off', 'ऐप बंद है') : n ? L(`${n} ${n === 1 ? 'job' : 'jobs'} today`, `आज ${n} काम`) : L('Free today', 'आज ख़ाली');
  };
};

/** Give a booking to someone, with the exact machine they should take. Also changes an earlier choice. */
export function GiveJob({ r, onClose }: { r?: Rental; onClose: () => void }) {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const load = useLoad();
  const [pick, setPick] = useState<{ id?: string; unit?: string; staff?: StaffId }>({});
  const mine = pick.id === r?.id ? pick : {};
  const free = r ? [...s.units.filter((u) => u.id === r.unit), ...freeUnits(s.units, s.rentals, r.kind, r.option)] : [];
  const unit = mine.unit ?? free[0]?.id;
  const staff = mine.staff ?? r?.staff ?? CREW.find((id) => !s.blocked.includes(id)) ?? 'rakesh';
  const name = TEAM[staff].name;
  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      title={r && L(`${bareName(r)[0]} for ${r.who[0]}`, `${r.who[1]} के लिए ${bareName(r)[1]}`)}
      foot={<button type="button" className="btn btn-navy w-full" onClick={() => { act.assign(r!.id, staff, unit); cheer(); onClose(); }}>{L(`Give to ${name[0]}`, `${name[1]} को दें`)}<Icon i="go" size={20} /></button>}
    >
      {r && (
        <>
          <p className="leading-snug">{r.address ? `${r.address}, ` : ''}{L(r.area, AREAS[r.area][1])}. {day(r.start, lang)}{r.at ? `, ${clock(r.at, lang)}` : ''}, {L(`for ${PLANS[r.plan].name[0]}`, `${PLANS[r.plan].name[1]} के लिए`)}.</p>
          <h3 className="mt-5 mb-2 font-semibold">{L('Which machine', 'कौन सी मशीन')}</h3>
          {free.length ? (
            <div role="radiogroup" aria-label={L('Machine', 'मशीन')} className="flex flex-wrap gap-2">
              {free.map((u) => <button key={u.id} type="button" role="radio" aria-checked={unit === u.id} aria-label={L(...unitLabel(u.id))} onClick={() => { tap(); setPick({ ...mine, id: r.id, unit: u.id }); }} className={`min-h-15 min-w-17 cursor-pointer rounded-ctl px-3 leading-tight font-bold ${unit === u.id ? 'bg-blue text-white' : 'bg-white'}`}><span className="block text-[1.25rem]">{u.no}</span><span className="t-xs font-medium">{L(...(MACHINES[u.kind].options.find((o) => o.id === u.option)?.short ?? MACHINES[u.kind].tag))}</span></button>)}
            </div>
          ) : <Notice i="info" tone="amber">{L(`None of your own ${low(MACHINES[r.kind].tag[0])} machines are free. One from a partner shop goes out, and joins your list.`, `अपनी कोई ${MACHINES[r.kind].tag[1]} मशीन ख़ाली नहीं है। पार्टनर दुकान से एक जाएगी और सूची में जुड़ेगी।`)}</Notice>}
          <h3 className="mt-5 mb-2 font-semibold">{L('Who takes it', 'कौन ले जाएगा')}</h3>
          <div role="radiogroup" aria-label={L('Person', 'व्यक्ति')} className="space-y-2">{CREW.map((id) => <Person key={id} id={id} on={staff === id} bad={s.blocked.includes(id)} note={load(id)} onPick={() => setPick({ ...mine, id: r.id, staff: id })} />)}</div>
        </>
      )}
    </Sheet>
  );
}

/** Plan when a machine is fetched, and by whom. */
export function Collect({ r, onClose }: { r?: Rental; onClose: () => void }) {
  const L = useL();
  const s = useStore();
  const load = useLoad();
  const [when, setWhen] = useState(firstDay);
  const [slot, setSlot] = useState<Slot>(() => slotsOn(firstDay())[0] ?? SLOTS[0]!);
  const [pick, setPick] = useState<StaffId>();
  const staff = pick ?? r?.staff ?? CREW.find((id) => !s.blocked.includes(id)) ?? 'rakesh';
  const name = TEAM[staff].name;
  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      title={L('When do we collect it?', 'कब लेने जाएँ?')}
      foot={<button type="button" className="btn btn-navy w-full" onClick={() => { act.collect(r!.id, slotAt(when, slot), staff); say([`${name[0]} collects it`, `${name[1]} लेने जाएँगे`]); cheer(); onClose(); }}>{L(`Send ${name[0]}`, `${name[1]} को भेजें`)}<Icon i="go" size={20} /></button>}
    >
      {r && isLate(r) && <div className="mb-4"><Notice i="alarm" tone="red">{L('Call the family first, so somebody is home.', 'पहले परिवार को फ़ोन कर लें, ताकि कोई घर पर हो।')}</Notice></div>}
      <div className="[&_.scroll-x]:-mx-5 [&_.scroll-x]:px-5"><Days value={when} from={firstDay()} n={8} onPick={(d) => { setWhen(d); if (!slotsOn(d).includes(slot)) setSlot(slotsOn(d)[0]!); }} /></div>
      <div className="mt-3"><Slots day={when} value={slot} onPick={setSlot} /></div>
      <h3 className="mt-5 mb-2 font-semibold">{L('Who goes', 'कौन जाएगा')}</h3>
      <div role="radiogroup" aria-label={L('Person', 'व्यक्ति')} className="space-y-2">{CREW.map((id) => <Person key={id} id={id} on={staff === id} bad={s.blocked.includes(id)} note={load(id)} onPick={() => setPick(id)} />)}</div>
    </Sheet>
  );
}

const WHAT: Record<Order['type'], T2> = { refill: ['Oxygen refill', 'ऑक्सीजन रिफिल'], sample: ['Blood sample', 'ख़ून का सैंपल'], medicines: ['Medicines', 'दवाएँ'] };

export function GiveOrder({ o, onClose }: { o?: Order; onClose: () => void }) {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const load = useLoad();
  const list: StaffId[] = o?.type === 'sample' ? STAFF.filter((id) => ['nurse', 'delivery', 'driver'].includes(TEAM[id].role)) : CREW;
  return (
    <Sheet open={!!o} onClose={onClose} title={o && L(`${WHAT[o.type][0]} for ${o.who[0]}`, `${o.who[1]} के लिए ${WHAT[o.type][1]}`)}>
      {o && (
        <>
          <p className="leading-snug">{L(o.area, AREAS[o.area][1])}. {day(o.day, lang)}, {L(...o.slot)}.</p>
          {o.lines.length > 0 && <p className="t-sm mt-1 text-soft">{o.lines.map((x) => L(...x)).join(', ')}</p>}
          {o.photo && <img src={o.photo} alt={L('Prescription', 'पर्ची')} className="mt-3 max-h-56 w-full rounded-ctl object-cover" />}
          <h3 className="mt-5 mb-2 font-semibold">{L('Who should go', 'कौन जाएगा')}</h3>
          <div role="radiogroup" aria-label={L('Person', 'व्यक्ति')} className="space-y-2">{list.map((id) => <Person key={id} id={id} bad={s.blocked.includes(id)} note={load(id)} onPick={() => { act.giveOrder(o.id, id); cheer(); onClose(); }} />)}</div>
        </>
      )}
    </Sheet>
  );
}

/** Which van goes on a trip. */
export function GiveVan({ t, onClose }: { t?: Trip; onClose: () => void }) {
  const L = useL();
  const s = useStore();
  const busy = new Set(s.trips.filter((x) => ['assigned', 'coming', 'arrived', 'riding'].includes(x.status)).map((x) => x.vehicle));
  return (
    <Sheet open={!!t} onClose={onClose} title={L('Which van?', 'कौन सी वैन?')}>
      <div className="space-y-2">
        {t && VEHICLES.map((v) => {
          const fits = v.types.includes(t.van);
          const taken = busy.has(v.id);
          const bad = !fits || taken;
          return (
            <button key={v.id} type="button" disabled={bad} onClick={() => { act.sendVan(t.id, v.id); cheer(); onClose(); }} className={`flex min-h-18 w-full items-center gap-3 rounded-ctl p-3 text-left ${bad ? 'bg-page' : 'cursor-pointer bg-white active:bg-red-tint'}`}>
              <span className={`grid size-12 flex-none place-items-center rounded-xl ${bad ? 'bg-line text-soft' : 'bg-red-tint text-red-deep'}`}><Icon i="ambulance" /></span>
              <span className="min-w-0 flex-1 leading-snug"><span className="t-h3 block">{L(...v.name)}</span><span className={`t-sm ${bad ? 'font-semibold text-red-deep' : 'text-soft'}`}>{taken ? L('On a trip now', 'अभी यात्रा पर') : !fits ? L('Does not have what the patient needs', 'मरीज़ की ज़रूरत का सामान नहीं') : L(`${TEAM[v.driver].name[0]} drives, ${v.plate}`, `${TEAM[v.driver].name[1]} चलाते हैं, ${v.plate}`)}</span></span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
