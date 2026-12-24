import { Suspense, lazy, useState } from 'react';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { AREAS } from '../data/agra';
import { MACHINES } from '../data/catalog';
import { act, itemName, rideAt, useStore } from '../data/store';
import type { Order, Rental } from '../data/types';
import { vanAt } from '../family/Track';
import { cheer, scan, tap, thud } from '../lib/device';
import { clock, low, rupee } from '../lib/format';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { areaOf, jobs } from '../logic/jobs';
import { unitLabel } from '../logic/rules';
import { wayTo } from '../ui/Day';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Field, Go, Notice, Photo, Say, Screen, Section, Sign, Still, useGo } from '../ui/kit';
import { CallFamily, Facts, List, useNow } from '../ui/parts';

const MapLive = lazy(() => import('../three/MapLive'));

/** Reads a machine's sticker, or lets the crew type its number when there is no camera. */
export function ScanBox({ kind, onRead, tone = 'btn-plum' }: { kind?: string; onRead: (unit: string) => void; tone?: string }) {
  const L = useL();
  const [no, setNo] = useState('');
  const [none, setNone] = useState(false);
  const read = async () => {
    const text = await scan(L('Point at the sticker on the machine', 'मशीन के स्टिकर पर कैमरा दिखाएँ'));
    if (text) onRead(text.trim().replace(/^CHC:/i, '').toLowerCase());
    else setNone(true);
  };
  return (
    <div>
      <button type="button" className={`btn w-full ${tone}`} onClick={read}><Icon i="scan" size={22} live />{L('Scan the sticker', 'स्टिकर स्कैन करें')}</button>
      {none && <p role="status" className="t-sm mt-2 text-soft">{L('Nothing was scanned. You can type the number too.', 'कुछ स्कैन नहीं हुआ। नंबर लिख भी सकते हैं।')}</p>}
      {kind && (
        <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (no) onRead(`${kind}-${Number(no)}`); }}>
          <label className="min-w-0 flex-1"><span className="t-sm mb-1 block text-soft">{L('Or type the number on it', 'या उस पर लिखा नंबर डालें')}</span><input className="input bg-page" inputMode="numeric" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
          <button type="submit" className="btn btn-tint-plum" disabled={!no}>{L('Check', 'जाँचें')}</button>
        </form>
      )}
    </div>
  );
}

/* ---------- One stop, step by step ---------- */

interface Step { i: IconName; name: T2; done: boolean; body: ReactNode; after?: string }

export function JobPage() {
  const { id = '' } = useParams();
  const L = useL();
  const s = useStore();
  const { go } = useGo();
  useNow();
  const r = s.rentals.find((x) => x.id === id);
  const o = s.orders.find((x) => x.id === id);
  if (o && o.status === 'ready') return <OrderJob o={o} />;
  if (!r || !['ready', 'onway', 'pickup'].includes(r.status))
    return (
      <Screen>
        <Field tone="plum"><Bar title={L('Job', 'काम')} onBack={() => go('/team', 'tab', true)} /></Field>
        <Say id="calendar" title={L('This job is finished', 'यह काम पूरा हो चुका है')} action={<Go to="/team" how="tab" className="btn btn-plum w-full">{L('My other jobs', 'मेरे बाकी काम')}</Go>} />
      </Screen>
    );
  return <Stop r={r} key={r.id} />;
}

function Stop({ r }: { r: Rental }) {
  const L = useL();
  const { go } = useGo();
  const take = r.status === 'pickup';
  const m = MACHINES[r.kind];
  const unit = r.unit ? unitLabel(r.unit) : m.name;
  const [wrong, setWrong] = useState<string>();
  const [seen, setSeen] = useState<number[]>([]);
  const [taught, setTaught] = useState(false);
  const p = r.ride ? rideAt(r.ride) : 0;
  const there = !!r.ride && p >= 1;
  const by = r.who;
  const j = jobs({ rentals: [r], orders: [], trips: [] })[0]!;

  const match = (read: string) => {
    if (read === r.unit) {
      setWrong(undefined);
      act.proof(r.id, { scan: true });
      return cheer();
    }
    thud();
    setWrong(useStore.getState().units.some((u) => u.id === read) ? L(`This is ${low(unitLabel(read)[0])}`, `यह ${unitLabel(read)[1]} है`) : L('That is not one of our stickers', 'यह हमारा स्टिकर नहीं है'));
  };
  const finish = () => {
    if (take) act.back(r.id);
    else act.delivered(r.id);
    cheer();
    go('/team', 'tab', true);
  };

  const check: Step = {
    i: 'scan', name: take ? ['Scan the machine', 'मशीन स्कैन करें'] : ['Pick the right machine', 'सही मशीन उठाएँ'], done: !!r.proof.scan,
    body: (
      <>
        <p className="mb-3 leading-snug">{L(`Look for ${low(unit[0])}. The scan makes sure nobody gets the wrong one.`, `${unit[1]} ढूँढें। स्कैन से ग़लत मशीन नहीं जाती।`)}</p>
        {wrong && <div className="mb-3"><Notice i="warn" tone="red">{L(`${wrong}. We need ${low(unit[0])}.`, `${wrong}। हमें ${unit[1]} चाहिए।`)}</Notice></div>}
        <ScanBox kind={r.kind} onRead={match} />
      </>
    ),
  };
  const drive: Step = {
    i: 'truck', name: ['Drive there', 'वहाँ पहुँचें'], done: there,
    body: r.ride ? (
      <>
        <div className="relative h-60 overflow-hidden rounded-ctl">
          <Suspense fallback={<div className="absolute inset-0 bg-[#c9d9f7]" />}>
            <MapLive className="absolute inset-0" ride={{ from: 'shop', to: AREAS[r.area][2], van: 'truck', start: 'shop', end: 'home', names: [L('Shop', 'दुकान'), L(...by)] }} at={vanAt(r.id)} label={L(`Way to ${r.area}`, `${AREAS[r.area][1]} का रास्ता`)} />
          </Suspense>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <a className="btn btn-sm btn-tint" href={wayTo(j)} target="_blank" rel="noreferrer"><Icon i="nav" size={19} />{L('Maps', 'मैप')}</a>
          <button type="button" className="btn btn-sm btn-plum" onClick={() => { tap(); act.arrive(r.id); }}>{L('I am at the door', 'दरवाज़े पर हूँ')}</button>
        </div>
      </>
    ) : (
      <>
        <p className="mb-3 leading-snug">{L(`The family gets a message when you start.`, 'निकलते ही परिवार को संदेश जाएगा।')}</p>
        <button type="button" className="btn btn-plum w-full" onClick={() => { tap(); act.leave(r.id); }}><Icon i="truck" live />{L('Start now', 'अभी निकलें')}</button>
      </>
    ),
  };
  const parts: Step = {
    i: 'list', name: ['Count every part', 'हर हिस्सा गिनें'], done: seen.length === m.comes.length,
    body: (
      <ul className="overflow-hidden rounded-ctl bg-page">
        {m.comes.map((c, i) => {
          const on = seen.includes(i);
          return (
            <li key={c[0]} className="not-first:border-t not-first:border-line">
              <button type="button" role="checkbox" aria-checked={on} onClick={() => { tap(); setSeen(on ? seen.filter((x) => x !== i) : [...seen, i]); }} className="flex min-h-13 w-full cursor-pointer items-center gap-3 px-3.5 py-2 text-left">
                <span className={`grid size-7 flex-none place-items-center rounded-lg ${on ? 'bg-green text-white' : 'bg-white shadow-[inset_0_0_0_2px_#8b98c4]'}`}>{on && <Icon i="check" size={18} weight={3} live />}</span>
                <span className="font-medium">{L(...c)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    ),
  };
  const photo: Step = {
    i: 'camera', name: take ? ['Photo of its condition', 'हालत की फ़ोटो'] : ['Set it up, take a photo', 'लगाएँ और फ़ोटो लें'], done: r.proof.photo !== undefined,
    body: <Photo value={r.proof.photo} onPhoto={(photo) => act.proof(r.id, { photo })} label={take ? L('Photo of the machine', 'मशीन की फ़ोटो') : L('Photo in the room', 'कमरे में लगी फ़ोटो')} hint={L('Saved with this rental', 'इसी किराए के साथ रहेगी')} sample={unit[0]} />,
  };
  const teach: Step = {
    i: 'speak', name: ['Show how it runs', 'चलाना सिखाएँ'], done: taught,
    body: (
      <>
        <ol className="list-decimal space-y-1.5 pl-5 leading-snug marker:font-bold marker:text-plum">{m.steps.map((x) => <li key={x[0]}>{L(...x)}</li>)}</ol>
        <button type="button" className="btn btn-plum mt-3.5 w-full" onClick={() => { tap(); setTaught(true); }}>{L('They did it once themselves', 'उन्होंने ख़ुद चलाकर देखा')}</button>
      </>
    ),
  };
  const cash: Step = {
    i: 'rupee', name: ['Collect the rent', 'किराया लें'], done: !!r.proof.cash,
    body: (
      <>
        <p className="t-h1 mb-3">{rupee(r.rent + (take ? 0 : r.deposit))}{!take && <span className="t-sm block font-normal text-soft">{L(`Rent ${rupee(r.rent)}, deposit ${rupee(r.deposit)}`, `किराया ${rupee(r.rent)}, जमा राशि ${rupee(r.deposit)}`)}</span>}</p>
        <button type="button" className="btn btn-green w-full" onClick={() => { cheer(); act.proof(r.id, { cash: true }); }}><Icon i="rupee" size={21} />{L('I have the money', 'पैसे मिल गए')}</button>
      </>
    ),
  };
  const sign: Step = {
    i: 'pen', name: ['Take a signature', 'साइन लें'], done: r.proof.sign !== undefined, after: !take && r.mine ? L('Signed in the app while booking', 'बुकिंग के समय ऐप में साइन किया') : undefined,
    body: <Signature name={L(...by)} onDone={(d) => act.proof(r.id, { sign: d })} />,
  };
  const steps = [...(take ? [drive, check, parts, photo] : [check, drive, photo, teach]), ...(r.paid ? [] : [cash]), sign];
  const now = steps.findIndex((x) => !x.done);
  const at = steps.map((_, i) => 0.1 + (0.8 * i) / (steps.length - 1));
  return (
    <Screen foot={now < 0 && <button type="button" className="btn btn-green w-full" onClick={finish}><Icon i="done" size={22} live />{take ? L('Take it back to the shop', 'दुकान ले जाएँ') : L('Finish the delivery', 'डिलीवरी पूरी करें')}</button>}>
      <Field tone="plum" beats={at.filter((_, i) => steps[i]!.done)} dots={at.filter((_, i) => !steps[i]!.done)}>
        <Bar title={take ? L('Pickup', 'पिकअप') : L('Delivery', 'डिलीवरी')} sub={r.at ? L(clock(r.at), clock(r.at, 'hi')) : undefined} trail={<CallFamily who={r.who} className="icon-btn" label={L('Call the family', 'परिवार को फ़ोन')}><Icon i="phone" size={22} /></CallFamily>} />
        <div className="flex items-center gap-1 pr-3 pl-5">
          <div className="min-w-0 flex-1"><p className="t-hero">{L(...by)}</p><p className="mt-1.5 leading-snug">{r.address && `${r.address}, `}{L(...areaOf(j))}</p><p className="leading-snug">{L(...unit)}, {L(...itemName(r)).split(', ')[1] ?? L(...m.name)}</p></div>
          <Still id={r.kind} eager className="size-28 flex-none" />
        </div>
      </Field>
      <ol className="space-y-2 px-4" aria-label={L('Steps', 'क़दम')}>
        {steps.map((x, i) => {
          const open = i === now;
          return (
            <li key={x.i} aria-current={open ? 'step' : undefined} className={`rounded-tile ${open ? 'bg-white p-4' : 'px-4 py-1.5'}`}>
              <div className="flex min-h-11 items-center gap-3">
                <span className={`grid size-10 flex-none place-items-center rounded-full ${x.done ? 'bg-green text-white' : open ? 'bg-plum text-white' : 'bg-line text-soft'}`}><Icon i={x.done ? 'check' : x.i} size={21} live={x.done ? 'done' : open && 'open'} weight={x.done ? 3 : 2.1} /></span>
                <h2 className={`min-w-0 flex-1 ${open ? 't-h2' : 't-h3'} ${x.done || open ? '' : 'text-soft'}`}>{L(...x.name)}{x.done && x.after && <span className="t-sm block font-normal text-soft">{x.after}</span>}</h2>
              </div>
              {open && <div className="up mt-3">{x.body}</div>}
            </li>
          );
        })}
      </ol>
    </Screen>
  );
}

function Signature({ name, onDone }: { name: string; onDone: (d: string) => void }) {
  const L = useL();
  const [d, setD] = useState<string>();
  return (
    <>
      <p className="mb-3 leading-snug">{L(`Hand the phone to ${name}.`, `फ़ोन ${name} को दें।`)}</p>
      <div className="rounded-ctl bg-page"><Sign value={d} onSign={setD} name={name} /></div>
      <button type="button" className="btn btn-plum mt-2 w-full" disabled={!d} onClick={() => { cheer(); onDone(d!); }}>{L('Save the signature', 'साइन सेव करें')}</button>
    </>
  );
}

/* ---------- Medicines, samples and refills ---------- */

function OrderJob({ o }: { o: Order }) {
  const L = useL();
  const { go } = useGo();
  const what: Record<Order['type'], T2> = { refill: ['Oxygen refill', 'ऑक्सीजन रिफिल'], sample: ['Blood sample', 'ख़ून का सैंपल'], medicines: ['Medicines', 'दवाएँ'] };
  const care: Record<Order['type'], T2> = {
    refill: ['Turn the key slowly, check for leaks with soap water, and take the empty one back.', 'चाबी धीरे खोलें, साबुन के पानी से रिसाव देखें और ख़ाली सिलेंडर वापस लाएँ।'],
    sample: ['Write the name on every tube before you leave the house.', 'घर से निकलने से पहले हर ट्यूब पर नाम लिखें।'],
    medicines: ['Match every strip with the prescription in front of the family.', 'परिवार के सामने हर पत्ते को पर्ची से मिलाएँ।'],
  };
  return (
    <Screen foot={<button type="button" className="btn btn-green w-full" onClick={() => { act.orderDone(o.id); cheer(); go('/team', 'tab', true); }}><Icon i="done" size={22} />{o.price ? L(`Done, got ${rupee(o.price)}`, `पूरा हुआ, ${rupee(o.price)} मिले`) : L('Done', 'पूरा हुआ')}</button>}>
      <Field tone="plum" beats={[0.5]}>
        <Bar title={L(...what[o.type])} sub={L(...o.slot)} trail={<CallFamily who={o.who} className="icon-btn" label={L('Call the family', 'परिवार को फ़ोन')}><Icon i="phone" size={22} /></CallFamily>} />
        <div className="flex items-center pr-4 pl-5"><p className="t-hero min-w-0 flex-1">{L(...o.who)}<span className="mt-1.5 block text-[1.0625rem] font-normal tracking-normal [font-stretch:100%]">{L(o.area, AREAS[o.area][1])}</span></p><Still id={o.type === 'refill' ? 'cylinder' : o.type === 'sample' ? 'sample' : 'medicines'} eager className="size-28 flex-none" /></div>
      </Field>
      <Section title={L('What to take', 'क्या ले जाना है')}><List>{o.lines.map((x) => <li key={x[0]} className="flex min-h-13 items-center gap-3 px-4 py-2 not-first:border-t not-first:border-line"><Icon i="check" size={20} className="text-green" /><span className="font-medium">{L(...x)}</span></li>)}</List></Section>
      {o.photo && <Section title={L('Prescription', 'पर्ची')}><img src={o.photo} alt={L('Photo of the prescription', 'पर्ची की फ़ोटो')} className="w-full rounded-tile" /></Section>}
      <Section><Notice i="info" tone="plum">{L(...care[o.type])}</Notice></Section>
      <Section><Facts rows={[[L('Collect', 'पैसे लेने हैं'), o.price ? rupee(o.price) : L('Ask the shop', 'दुकान से पूछें')], [L('Time', 'समय'), L(...o.slot)]]} /><a className="btn btn-tint mt-2 w-full" href={wayTo(o)} target="_blank" rel="noreferrer"><Icon i="nav" size={20} />{L('Open the way in Maps', 'मैप में रास्ता खोलें')}</a></Section>
    </Screen>
  );
}
