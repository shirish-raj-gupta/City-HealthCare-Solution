import { useDeferredValue, useState } from 'react';
import type { ReactNode } from 'react';
import { AREAS } from '../data/agra';
import { KINDS, MACHINES, SERVICES, optionOf } from '../data/catalog';
import { STAFF, TEAM, placeName } from '../data/seed';
import { act, bareName, itemName, useStore } from '../data/store';
import type { State } from '../data/store';
import type { Order, Rental, Trip } from '../data/types';
import { clock, day, days, low, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { jobs } from '../logic/jobs';
import { dueThisWeek, needsYou, onDuty, stock, sum, unitLabel, unitState } from '../logic/rules';
import type { Need } from '../logic/rules';
import { kindsIn, norm, numberIn } from '../logic/words';
import { DayLine, Stop, beatsOf } from '../ui/Day';
import { Mark } from '../ui/Logo';
import { STATE } from '../ui/Units';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Field, Go, More, Screen, Section, TAG, Tag, useGo } from '../ui/kit';
import { List, Row } from '../ui/parts';
import { Tools } from '../ui/shell';
import { GiveJob, GiveOrder, GiveVan } from './pick';

/** A number inside a sentence that opens what it counts. */
const Num = ({ to, children }: { to: string; children: ReactNode }) => (
  <Go to={to} how="tab" className="-my-1.5 inline-block py-1.5 font-extrabold text-yellow underline decoration-yellow/55 decoration-2 underline-offset-[5px] active:text-white">{children}</Go>
);

export function Today() {
  const L = useL();
  const s = useStore();
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const [job, setJob] = useState<string>();
  const [order, setOrder] = useState<string>();
  const [trip, setTrip] = useState<string>();
  const text = useDeferredValue(q);
  const c = stock(s.units, s.rentals);
  const money = sum(dueThisWeek(s.dues));
  const list = jobs(s).filter((j) => j.day <= 0);
  const needs = needsYou(s);
  const night = s.rentals.filter((r) => r.night);
  const duty = STAFF.flatMap((id) => { const on = onDuty(s.care, id, 0); return on ? [{ id, on }] : []; });
  return (
    <Screen>
      <Field tone="navy" beats={beatsOf(list)}>
        <div className="flex items-center gap-2 pt-2 pr-2 pl-4">
          <span className="grid size-11 flex-none place-items-center rounded-full bg-white"><Mark size={34} /></span>
          <p className="min-w-0 flex-1 truncate font-semibold">{L('Namaste, Pankaj ji', 'नमस्ते, पंकज जी')}</p>
          <Tools />
        </div>
        <h1 className="sr-only">{L('Today at the shop', 'दुकान में आज')}</h1>
        <p className="px-5 pt-3 text-[1.5625rem] leading-[1.42] font-semibold tracking-[-0.01em] [font-stretch:90%]">
          {L('', `${c.total} में से `)}<Num to="/owner/stock">{c.out}</Num>{L(` of ${c.total} machines are out. `, ' मशीनें बाहर हैं। ')}
          <Num to="/owner/rentals?show=today">{c.today}</Num>{L(c.late ? ' come back today and ' : ' come back today. ', c.late ? ' आज लौटेंगी, ' : ' आज लौटेंगी। ')}
          {c.late > 0 && <><Num to="/owner/rentals?show=late">{c.late}</Num>{L(c.late === 1 ? ' is late. ' : ' are late. ', ' लेट है। ')}</>}
          {L('', 'इस हफ़्ते ')}<Num to="/owner/payments">{rupee(money)}</Num>{L(' to collect this week.', ' लेने हैं।')}
        </p>
        <div className="px-4 pt-4 pb-1">
          <label className="relative block">
            <span className="sr-only">{L('Find a machine or a family', 'मशीन या परिवार ढूँढें')}</span>
            <Icon i="search" size={22} className="absolute top-1/2 left-4 -translate-y-1/2 text-blue" />
            <input type="search" enterKeyHint="search" className="input pl-12 shadow-none [&::-webkit-search-cancel-button]:hidden" placeholder={L('“BiPAP 3” or a family’s name', '“बाईपैप 3” या परिवार का नाम')} value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <button type="button" className="icon-btn absolute top-0.5 right-0.5 text-soft" aria-label={L('Clear search', 'मिटाएँ')} onClick={() => setQ('')}><Icon i="close" size={20} /></button>}
          </label>
        </div>
      </Field>

      {text.trim().length > 1 ? <Found q={text} /> : (
        <>
          <DayLine />
          <Section title={needs.length ? L('Needs you now', 'अभी आपका काम') : undefined} className="!mt-5">
            {needs.length ? (
              <>
                <List>{(all ? needs : needs.slice(0, 5)).map((n, i) => <NeedRow key={i} n={n} onJob={setJob} onOrder={setOrder} onTrip={setTrip} />)}</List>
                {needs.length > 5 && <button type="button" aria-expanded={all} className="mt-1 min-h-12 w-full cursor-pointer font-semibold text-blue-deep" onClick={() => setAll(!all)}>{all ? L('Show less', 'कम दिखाएँ') : L(`${needs.length - 5} more`, `${needs.length - 5} और`)}</button>}
              </>
            ) : <div className="flex items-center gap-3.5 rounded-tile bg-green-tint p-4 text-green"><Icon i="done" size={28} live /><p className="t-h3">{L('All clear. Nothing is waiting for you.', 'सब ठीक है। कुछ बाकी नहीं।')}</p></div>}
          </Section>

          <Section title={L('On the road today', 'आज रास्ते में')} trail={<More to="/owner/dispatch">{L('Map', 'नक्शा')}</More>}>
            {list.length ? <List>{list.map((j) => <Stop key={j.id} j={j} to={j.t === 'bring' || j.t === 'take' ? `/owner/rentals/${j.id}` : '/owner/dispatch'} who={j.staff && L(`${TEAM[j.staff].name[0]} is on it`, `${TEAM[j.staff].name[1]} के पास`)} />)}</List> : <p className="text-soft">{L('No more stops today.', 'आज और कहीं जाना नहीं है।')}</p>}
          </Section>

          {duty.length > 0 && (
            <Section title={L('On duty in homes', 'घरों में ड्यूटी पर')} trail={<More to="/owner/roster">{L('Roster', 'ड्यूटी चार्ट')}</More>}>
              <List>{duty.map(({ id, on }) => <Row key={id} face={id} to="/owner/roster" title={L(...TEAM[id].name)} sub={`${L(...on.who)}, ${L(on.area, AREAS[on.area][1])}`} trail={on.checkedIn ? <Tag tone="green" i="check">{L(clock(on.checkedIn), clock(on.checkedIn, 'hi'))}</Tag> : undefined} />)}</List>
            </Section>
          )}

          {night.length > 0 && (
            <Section title={L('Booked while you slept', 'रात में आई बुकिंग')}>
              <List>{night.map((r) => <Row key={r.id} art={r.kind} to={`/owner/rentals/${r.id}`} title={L(...r.who)} sub={`${L(...itemName(r))}, ${L(r.area, AREAS[r.area][1])}`} trail={<span className="t-h3">{rupee(r.rent)}</span>} />)}</List>
            </Section>
          )}
        </>
      )}

      <GiveJob r={s.rentals.find((r) => r.id === job && r.status === 'new')} onClose={() => setJob(undefined)} />
      <GiveOrder o={s.orders.find((o) => o.id === order && o.status === 'new')} onClose={() => setOrder(undefined)} />
      <GiveVan t={s.trips.find((t) => t.id === trip)} onClose={() => setTrip(undefined)} />
    </Screen>
  );
}

/* ---------- What is waiting ---------- */

/** "Electric. ", when a machine comes in more than one kind and its name does not say which. */
const kindOf = (r: Rental): T2 => {
  const [m, o] = [MACHINES[r.kind], optionOf(r.kind, r.option)];
  return m.options.length > 1 && !o.full ? [`${o.short[0]}. `, `${o.short[1]}। `] : ['', ''];
};

interface Say { i: IconName; tone: keyof typeof TAG; title: T2; sub: T2; to?: string; does: T2; run: () => void; done?: boolean }

export function NeedRow({ n, onJob, onOrder, onTrip }: { n: Need; onJob: (id: string) => void; onOrder: (id: string) => void; onTrip: (id: string) => void }) {
  const L = useL();
  const { go } = useGo();
  const area = (a: Rental['area']) => AREAS[a][1];
  const x = ((): Say => {
    switch (n.t) {
      case 'trip': {
        const t: Trip = n.trip;
        return { i: 'ambulance', tone: 'red', title: t.status === 'planned' ? ['Choose a van', 'वैन चुनें'] : ['Ambulance needed now', 'एम्बुलेंस अभी चाहिए'], sub: [`${t.who[0]}, ${t.from} to ${placeName(t.to)[0]}${t.day !== undefined ? `, ${onDay(t.day, 'en')}` : ''}`, `${t.who[1]}, ${area(t.from)} से ${placeName(t.to)[1]}${t.day !== undefined ? `, ${day(t.day, 'hi')}` : ''}`], does: ['Send', 'भेजें'], run: () => onTrip(t.id) };
      }
      case 'late': {
        const r = n.rental;
        const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
        return { i: 'alarm', tone: 'red', title: [`${name[0]} is ${days(-r.end)[0]} late`, `${days(-r.end)[1]} से लेट है ${name[1]}`], sub: [`${r.who[0]}, ${r.area}${r.paid ? '' : `. ${rupee(r.rent)} also due`}`, `${r.who[1]}, ${area(r.area)}${r.paid ? '' : `। ${rupee(r.rent)} भी बाकी`}`], to: `/owner/rentals/${r.id}`, does: r.reminded ? ['Sent', 'भेजा'] : ['Remind', 'याद दिलाएँ'], done: !!r.reminded, run: () => act.remind(r.id) };
      }
      case 'assign': {
        const r = n.rental;
        return { i: 'truck', tone: 'blue', title: [`${bareName(r)[0]} for ${r.who[0]}`, `${r.who[1]} के लिए ${bareName(r)[1]}`], sub: [`${kindOf(r)[0]}${r.area}, ${onDay(r.start, 'en')}${r.at ? `, ${clock(r.at)}` : ''}`, `${kindOf(r)[1]}${area(r.area)}, ${day(r.start, 'hi')}${r.at ? `, ${clock(r.at, 'hi')}` : ''}`], to: `/owner/rentals/${r.id}`, does: ['Give', 'काम दें'], run: () => onJob(r.id) };
      }
      case 'care':
        return { i: 'heart', tone: 'plum', title: [`Choose someone for ${n.care.who[0]}`, `${n.care.who[1]} के लिए चुनें`], sub: [`${SERVICES[n.care.service].name[0]}, from ${onDay(n.care.start, 'en')}`, `${SERVICES[n.care.service].name[1]}, ${day(n.care.start, 'hi')} से`], does: ['Choose', 'चुनें'], run: () => go(`/owner/roster?for=${n.care.id}`) };
      case 'order': {
        const o: Order = n.order;
        const what: Record<Order['type'], [IconName, T2]> = { refill: ['wind', ['Oxygen refill', 'ऑक्सीजन रिफिल']], sample: ['test', ['Blood sample', 'ख़ून का सैंपल']], medicines: ['pill', ['Medicines', 'दवाएँ']] };
        const [i, t] = what[o.type];
        return { i, tone: 'plum', title: [`${t[0]} for ${o.who[0]}`, `${o.who[1]} के लिए ${t[1]}`], sub: [`${o.area}, ${onDay(o.day, 'en')}, ${o.slot[0]}`, `${area(o.area)}, ${day(o.day, 'hi')}, ${o.slot[1]}`], does: ['Give', 'काम दें'], run: () => onOrder(o.id) };
      }
      case 'low': {
        const m = MACHINES[n.kind];
        return { i: 'boxes', tone: 'amber', title: n.free ? [`Only ${n.free} ${low(m.name[0])} left`, `सिर्फ़ ${n.free} ${m.name[1]} बची`] : [`No ${low(m.name[0])} left`, `${m.name[1]} ख़त्म`], sub: ['See when the next ones come back', 'देखें अगली कब लौटेगी'], does: ['See', 'देखें'], run: () => go(`/owner/rentals?kind=${n.kind}`) };
      }
      case 'service': {
        const u = n.unit;
        return { i: 'wrench', tone: 'amber', title: [`${unitLabel(u.id)[0]} needs service`, `${unitLabel(u.id)[1]} की सर्विस`], sub: [`${u.serviceWork[0]}, ${onDay(u.nextService, 'en')}`, `${u.serviceWork[1]}, ${day(u.nextService, 'hi')}`], to: `/owner/unit/${u.id}`, does: ['Open', 'खोलें'], run: () => go(`/owner/unit/${u.id}`) };
      }
    }
  })();
  return <Row i={x.i} tone={x.tone} live={n.t === 'trip' || n.t === 'late'} title={L(...x.title)} sub={L(...x.sub)} to={x.to} trail={<button type="button" disabled={x.done} onClick={x.run} className={`btn btn-sm relative z-10 flex-none px-3.5 ${x.tone === 'red' ? 'btn-red' : 'btn-tint'}`}>{x.done && <Icon i="check" size={17} live />}{L(...x.does)}</button>} />;
}

/* ---------- Search ---------- */

function find(q: string, s: State) {
  const t = norm(q);
  const kinds = kindsIn(t);
  const no = numberIn(t);
  const units = s.units.filter((u) => kinds.includes(u.kind) && (no === undefined || u.no === no));
  const word = t.trim();
  const people = kinds.length ? [] : s.rentals.filter((r) => r.status !== 'done' && [r.who[0], r.who[1], r.area, AREAS[r.area][1]].some((x) => norm(x).includes(word)));
  return { units, people };
}

function Found({ q }: { q: string }) {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const { units, people } = find(q, s);
  if (!units.length && !people.length)
    return <Section title={L('Nothing found', 'कुछ नहीं मिला')} className="!mt-4"><p className="mb-3 text-soft">{L('Try a machine and its number, a family’s name, or an area.', 'मशीन और नंबर, परिवार का नाम या इलाका लिखें।')}</p><div className="flex flex-wrap gap-2">{KINDS.slice(0, 5).map((k) => <Go key={k} to={`/owner/stock?kind=${k}`} className="chip">{L(...MACHINES[k].tag)}</Go>)}</div></Section>;
  return (
    <Section title={L(`${units.length + people.length} found`, `${units.length + people.length} मिले`)} className="!mt-4">
      <List>
        {units.map((u) => { const r = s.rentals.find((x) => x.unit === u.id && x.status !== 'done'); const st = STATE[unitState(u, s.rentals)]; return <Row key={u.id} art={u.kind} to={`/owner/unit/${u.id}`} title={L(...unitLabel(u.id))} sub={r ? `${L(...r.who)}, ${L(r.area, AREAS[r.area][1])}` : u.service ? L(...u.service) : L('In the shop', 'दुकान में')} trail={<Tag tone={st.tone}>{L(...st.name)}</Tag>} />; })}
        {people.map((r) => <Row key={r.id} art={r.kind} to={`/owner/rentals/${r.id}`} title={L(...r.who)} sub={`${r.unit ? L(...unitLabel(r.unit)) : L(...itemName(r))}, ${L(r.area, AREAS[r.area][1])}`} trail={<span className="t-sm text-soft">{L(`to ${day(r.end, 'en', false)}`, `${day(r.end, lang, false)} तक`)}</span>} />)}
      </List>
    </Section>
  );
}
