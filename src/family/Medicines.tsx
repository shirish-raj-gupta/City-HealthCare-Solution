import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { REFILL, SAMPLE_VISIT, SUPPLIES, TESTS } from '../data/catalog';
import { TEAM } from '../data/seed';
import { act, useStore } from '../data/store';
import type { Order } from '../data/types';
import { cheer, tap } from '../lib/device';
import { day, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Choose, Days, Field, Money, Notice, Photo, Screen, Section, Stepper, Still, useGo } from '../ui/kit';
import { List, Row, SLOTS, Slots, Where, firstDay, slotsOn } from '../ui/parts';
import type { Slot } from '../ui/parts';

type Tab = 'meds' | 'tests' | 'refill';
const TYPE: Record<Tab, Order['type']> = { meds: 'medicines', tests: 'sample', refill: 'refill' };
const ICON: Record<Order['type'], IconName> = { medicines: 'pill', sample: 'test', refill: 'wind' };
const MORNING: Slot = { from: 7, to: 9, name: ['7 to 9 AM', 'सुबह 7 से 9'] };

export function Medicines() {
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab | null) ?? 'meds';
  const s = useStore();
  const [n, setN] = useState<Record<string, number>>({});
  const [slip, setSlip] = useState<string>();
  const [tests, setTests] = useState<string[]>([]);
  const [size, setSize] = useState<'small' | 'large'>(() => (s.rentals.find((r) => r.mine && r.kind === 'cylinder' && r.status === 'here')?.option as 'small' | undefined) ?? 'large');
  const [count, setCount] = useState(1);
  const [when, setWhen] = useState(() => (tab === 'tests' ? 1 : firstDay()));
  const [slot, setSlot] = useState<Slot>(() => slotsOn(firstDay())[0] ?? SLOTS[0]!);
  const [done, setDone] = useState<Order>();
  const [bad, setBad] = useState(false);

  if (done)
    return (
      <Screen className="bg-white" foot={<button type="button" className="btn w-full btn-blue" onClick={() => go('/home', 'tab', true)}>{L('Back to the room', 'कमरे पर वापस')}</button>}>
        <Field tone="blue" beats={[0.17, 0.5, 0.83]}><div className="grid h-72 place-items-center"><Still id={tab === 'meds' ? 'medicines' : tab === 'tests' ? 'sample' : 'cylinder'} eager className="drop mt-10 h-52 w-60" /></div></Field>
        <div className="up px-5" role="status">
          <h1 className="t-hero">{L('We have your order', 'ऑर्डर मिल गया')}</h1>
          <p className="mt-1.5 text-[1.0625rem]">{L(`Someone comes ${onDay(done.day, 'en')}, ${done.slot[0]}. You pay at the door${done.price ? `, ${rupee(done.price)}` : ' when the medicines are priced'}.`, `${day(done.day, lang)}, ${done.slot[1]} आएँगे। पैसे दरवाज़े पर दें${done.price ? `, ${rupee(done.price)}` : ', दवा के दाम के हिसाब से'}।`)}</p>
        </div>
      </Screen>
    );

  const items = SUPPLIES.filter((x) => n[x.id]);
  const picked = TESTS.filter((x) => tests.includes(x.id));
  const total = tab === 'meds' ? items.reduce((t, x) => t + x.price * n[x.id]!, 0) : tab === 'tests' ? (picked.length ? SAMPLE_VISIT : 0) + picked.reduce((t, x) => t + x.price, 0) : REFILL[size]! * count;
  const ready = tab === 'meds' ? !!slip || items.length > 0 : tab === 'tests' ? picked.length > 0 : true;
  const lines: T2[] = tab === 'meds' ? [...(slip ? [['Medicines from the prescription', 'पर्ची की दवाएँ'] as T2] : []), ...items.map((x): T2 => [`${n[x.id]} × ${x.name[0]}`, `${n[x.id]} × ${x.name[1]}`])] : tab === 'tests' ? picked.map((x) => x.name) : [[`${count} ${size} cylinder ${count === 1 ? 'refill' : 'refills'}`, `${count} ${size === 'small' ? 'छोटा' : 'बड़ा'} सिलेंडर रिफिल`]];
  const send = () => {
    if (!ready || !s.address.line.trim()) return setBad(true);
    setDone(act.order({ type: TYPE[tab], lines, photo: slip, price: total, day: when, slot: tab === 'tests' ? MORNING.name : slot.name, hour: tab === 'tests' ? MORNING.from : slot.from }));
    cheer();
  };
  const orders = s.orders.filter((o) => o.mine && o.status !== 'done');
  const turn = (t: Tab) => { setParams({ tab: t }, { replace: true }); setWhen(t === 'tests' ? 1 : firstDay()); setBad(false); };

  return (
    <Screen foot={<div className="flex items-center gap-4"><p className="min-w-0 flex-1 leading-tight">{total > 0 ? <Money n={total} className="t-h1 block" /> : <span className="t-h3 block">{slip ? L('Priced by the chemist', 'दाम दुकानदार बताएगा') : L('Nothing added yet', 'अभी कुछ नहीं जोड़ा')}</span>}{(total > 0 || slip) && <span className="t-sm text-soft">{L('pay at the door', 'पैसे दरवाज़े पर')}</span>}</p><button type="button" className="btn min-w-36 btn-blue" onClick={send}>{L('Order', 'मँगाएँ')}<Icon i="go" size={20} /></button></div>}>
      <Field tone="blue" beats={[0.17 + ['meds', 'tests', 'refill'].indexOf(tab) * 0.33]}>
        <Bar title={L('Medicines and tests', 'दवा और जाँच')} />
        <div className="px-4 pt-2">
          <div role="tablist" className="grid grid-cols-[1.2fr_1fr_1.15fr] gap-1 rounded-ctl bg-white/16 p-1">
            {([['meds', L('Medicines', 'दवा'), 'pill'], ['tests', L('Tests', 'जाँच'), 'test'], ['refill', L('Oxygen', 'ऑक्सीजन'), 'wind']] as [Tab, string, IconName][]).map(([t, name, i]) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { tap(); turn(t); }} className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1 font-semibold transition-colors ${tab === t ? 'bg-white text-navy' : 'text-white'}`}><Icon i={i} size={19} live={tab === t && t} />{name}</button>
            ))}
          </div>
        </div>
      </Field>

      {orders.length > 0 && <Section title={L('On its way to you', 'आपके लिए आ रहा है')}><List>{orders.map((o) => <Row key={o.id} i={ICON[o.type]} title={o.lines.map((x) => L(...x)).join(', ')} sub={`${day(o.day, lang)}, ${L(...o.slot)}. ${o.staff ? L(`${TEAM[o.staff].name[0]} brings it`, `${TEAM[o.staff].name[1]} के पास है`) : L('Waiting for the shop', 'दुकान तय कर रही है')}`} />)}</List></Section>}

      {tab === 'meds' && (
        <>
          <Section title={L('From a prescription', 'पर्ची से')}><Photo value={slip} onPhoto={setSlip} i="papers" label={L('Photo of the prescription', 'पर्ची की फ़ोटो')} hint={L('The chemist reads it and calls you', 'दुकानदार पढ़कर आपको फ़ोन करेगा')} sample="SAMPLE SLIP" /></Section>
          <Section title={L('For daily care', 'रोज़ की देखभाल के लिए')}>
            <ul className="overflow-hidden rounded-tile bg-white">
              {SUPPLIES.map((x) => (
                <li key={x.id} className="flex items-center gap-2 py-2 pr-2 pl-4 not-first:border-t not-first:border-line">
                  <div className="min-w-0 flex-1"><p className="leading-snug font-semibold">{L(...x.name)}</p><p className="t-sm text-soft">{rupee(x.price)}</p></div>
                  {n[x.id] ? <Stepper label={L(...x.name)} value={n[x.id]!} max={20} onChange={(v) => setN({ ...n, [x.id]: v })} /> : <button type="button" className="btn btn-sm btn-tint" aria-label={L(`Add ${x.name[0]}`, `${x.name[1]} जोड़ें`)} onClick={() => { tap(); setN({ ...n, [x.id]: 1 }); }}>{L('Add', 'जोड़ें')}</button>}
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}

      {tab === 'tests' && (
        <Section title={L('Which tests', 'कौन सी जाँच')}>
          <ul className="overflow-hidden rounded-tile bg-white">
            {TESTS.map((x) => {
              const on = tests.includes(x.id);
              return (
                <li key={x.id} className="not-first:border-t not-first:border-line">
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => { tap(); setTests(on ? tests.filter((t) => t !== x.id) : [...tests, x.id]); }} className="flex min-h-15 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left active:bg-blue-tint">
                    <span className={`grid size-7 flex-none place-items-center rounded-lg transition-colors ${on ? 'bg-blue text-white' : 'shadow-[inset_0_0_0_2px_#8b98c4]'}`}>{on && <Icon i="check" size={19} weight={3} live />}</span>
                    <span className="min-w-0 flex-1 leading-snug font-semibold">{L(...x.name)}</span><span>{rupee(x.price)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="t-sm mt-2.5 px-1 text-soft">{L(`The home visit is ${rupee(SAMPLE_VISIT)}. The report comes on WhatsApp.`, `घर आने के ${rupee(SAMPLE_VISIT)}। रिपोर्ट व्हाट्सऐप पर।`)}</p>
        </Section>
      )}

      {tab === 'refill' && (
        <Section title={L('Which cylinder', 'कौन सा सिलेंडर')}>
          <Choose label={L('Which cylinder', 'कौन सा सिलेंडर')} value={size} onPick={setSize} items={(['small', 'large'] as const).map((v) => ({ v, name: v === 'small' ? L('Small', 'छोटा') : L('Large', 'बड़ा'), sub: L(`${rupee(REFILL[v]!)} each`, `${rupee(REFILL[v]!)} एक`) }))} />
          <div className="mt-2.5 flex items-center justify-between rounded-ctl bg-white py-1.5 pr-1.5 pl-4"><span className="font-semibold">{L('How many', 'कितने')}</span><Stepper label={L('How many', 'कितने')} value={count} min={1} max={6} onChange={setCount} /></div>
          <div className="mt-2.5"><Notice i="alarm" tone="amber">{L('Running out right now? Call the shop, do not wait for the slot.', 'अभी ख़त्म हो रहा है? दुकान को फ़ोन करें, समय का इंतज़ार न करें।')}</Notice></div>
        </Section>
      )}

      {bad && !ready && <Section><Notice i="info" tone="red">{tab === 'meds' ? L('Add a photo of the prescription, or pick something from the list.', 'पर्ची की फ़ोटो जोड़ें, या सूची से कुछ चुनें।') : L('Pick at least one test.', 'कम से कम एक जाँच चुनें।')}</Notice></Section>}

      <Section title={L('When', 'कब')}>
        <Days value={when} from={tab === 'tests' ? 1 : firstDay()} n={8} onPick={(d) => { setWhen(d); if (!slotsOn(d).includes(slot)) setSlot(slotsOn(d)[0]!); }} />
        {tab === 'tests' ? <p className="mt-3 flex items-center gap-2.5"><Icon i="clock" size={21} className="text-blue" />{L('7 to 9 AM, before breakfast', 'सुबह 7 से 9, नाश्ते से पहले')}</p> : <div className="mt-3"><Slots day={when} value={slot} onPick={setSlot} /></div>}
      </Section>
      <Section title={L('To this address', 'इस पते पर')}><Where bad={bad} /></Section>
    </Screen>
  );
}
