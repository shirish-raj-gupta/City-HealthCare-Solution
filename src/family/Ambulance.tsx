import { Suspense, lazy, useState } from 'react';
import { useParams } from 'react-router';
import { AREAS, HOSPITALS, kmBetween } from '../data/agra';
import type { Hospital, Node } from '../data/agra';
import { SHOP, VANS } from '../data/catalog';
import type { VanType } from '../data/catalog';
import { TEAM, VEHICLES, placeName } from '../data/seed';
import { act, tripAt, useStore } from '../data/store';
import type { Trip } from '../data/types';
import { callLink, cheer, tap, waLink } from '../lib/device';
import { onDay, day, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { fare } from '../logic/rules';
import { Crescents } from '../ui/Logo';
import { SketchNote } from '../ui/Map';
import { Pulse } from '../ui/Pulse';
import { Sos } from '../ui/Sos';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Choose, Days, Field, Go, Hold, MapBack, Notice, Say, Screen, Section, Still, Sure, useGo } from '../ui/kit';
import { Bill, Face, SLOTS, Select, Slots, Where, firstDay, minutesLeft, mins, slotName, slotsOn, useNow } from '../ui/parts';
import type { Slot } from '../ui/parts';
import { TabHead } from '../ui/shell';

const MapLive = lazy(() => import('../three/MapLive'));

export const running = (t: Trip) => ['finding', 'assigned', 'coming', 'arrived', 'riding'].includes(t.status);
export const tripPos = (id: string) => () => {
  const t = useStore.getState().trips.find((x) => x.id === id);
  return t ? (t.status === 'assigned' ? 0 : tripAt(t)) : 1;
};

/** The two legs of a trip: from the shop to the patient, then on to where they are going. */
export function legs(t: Pick<Trip, 'from' | 'to'>): { first: { from: Node; to: Node }; then: { from: Node; to: Node }; km: number } {
  const home = AREAS[t.from][2];
  const place = t.to === 'home' ? 'snmc' : HOSPITALS[t.to].node;
  const pick = t.to === 'home' ? place : home;
  return { first: { from: 'shop', to: pick }, then: { from: pick, to: t.to === 'home' ? home : place }, km: kmBetween('shop', pick) };
}

/** What a running trip is doing now, in a few words. */
function news(t: Trip): T2 {
  const by = TEAM[VEHICLES.find((x) => x.id === t.vehicle)?.driver ?? 'imran'].name;
  const place = placeName(t.to);
  const left = mins(minutesLeft(t.status === 'riding' ? t.km : legs(t).km, tripPos(t.id)()));
  if (t.status === 'finding') return ['Finding the nearest van', 'सबसे पास की वैन ढूँढ रहे हैं'];
  if (t.status === 'assigned') return [`${by[0]} is starting now`, `${by[1]} निकल रहे हैं`];
  if (t.status === 'arrived') return ['The ambulance is at your door', 'एम्बुलेंस दरवाज़े पर है'];
  if (t.status === 'riding') return [`${left[0]} to ${place[0]}`, `${place[1]}, ${left[1]} में`];
  return [`${left[0]} away`, `${left[1]} में पहुँचेगी`];
}

/** The family's running trip, for the screens they look at first. */
export function LiveTrip() {
  const L = useL();
  useNow();
  const t = useStore((s) => s.trips.find((x) => x.mine && running(x)));
  if (!t) return null;
  return (
    <Go to={`/ambulance/${t.id}`} className="flex items-center gap-4 rounded-tile bg-red p-4 text-white active:bg-red-deep">
      <Icon i="ambulance" size={30} live />
      <span className="min-w-0 flex-1"><span className="t-h3 block">{L(...news(t))}</span><span className="t-sm">{L('See your ambulance', 'आपकी एम्बुलेंस, नक्शे पर देखें')}</span></span>
      <Icon i="next" />
    </Go>
  );
}

const SAYS: T2[] = [
  ['Trouble breathing', 'साँस की तकलीफ़'], ['Chest pain', 'सीने में दर्द'], ['Not waking up', 'होश नहीं है'], ['Fall or injury', 'गिरना या चोट'], ['Bleeding', 'ख़ून बह रहा है'], ['Weakness, dizzy', 'कमज़ोरी, चक्कर'],
];
const WHY: T2[] = [['Discharge', 'अस्पताल से छुट्टी'], ['Dialysis', 'डायलिसिस'], ['Scan or test', 'स्कैन या जाँच'], ['Doctor visit', 'डॉक्टर को दिखाना']];

export function Ambulance() {
  const L = useL();
  const { go } = useGo();
  const s = useStore();
  const live = s.trips.find((t) => t.mine && running(t));
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [van, setVan] = useState<VanType>('basic');
  const [to, setTo] = useState<Hospital | 'home'>('sn');
  const [says, setSays] = useState<string[]>([]);
  const [date, setDate] = useState(1);
  const [slot, setSlot] = useState<Slot>(SLOTS[0]!);
  const [bad, setBad] = useState(false);
  const list = when === 'now' ? SAYS : WHY;
  const type: VanType = when === 'later' && van === 'basic' ? 'transfer' : van;
  const km = to === 'home' ? kmBetween('snmc', AREAS[s.address.area][2]) : kmBetween(AREAS[s.address.area][2], HOSPITALS[to].node);
  const price = fare(type, km);
  const send = () => {
    if (!s.address.line.trim()) return setBad(true);
    const t = act.ambulance({ van: type, from: s.address.area, address: s.address.line, to, says: list.filter((x) => says.includes(x[0])), floor: s.address.floor, lift: s.address.lift, day: when === 'later' ? date : undefined, slot: when === 'later' ? slot.name[0] : undefined, hour: when === 'later' ? slot.from : undefined });
    cheer();
    go(`/ambulance/${t.id}`);
  };
  return (
    <Screen>
      <TabHead tone="red" beats={[0.5]} title={L('Ambulance', 'एम्बुलेंस')} sub={L('In an emergency, call first. Fill nothing.', 'इमरजेंसी में पहले फ़ोन करें। कुछ न भरें।')}>
        <div className="px-4 pt-4"><Sos /></div>
      </TabHead>

      {live && <Section><LiveTrip /></Section>}

      <Section title={L('Book one of our vans', 'हमारी वैन बुक करें')}>
        <Choose tone="red" label={L('When', 'कब')} value={when} onPick={(v) => { setWhen(v); setSays([]); }} items={[{ v: 'now', name: L('Now', 'अभी'), sub: L('Comes at once', 'तुरंत आएगी') }, { v: 'later', name: L('On a day', 'किसी दिन'), sub: L('Discharge, dialysis', 'छुट्टी, डायलिसिस') }]} />
        <ul role="radiogroup" aria-label={L('Type of van', 'वैन का प्रकार')} className="mt-3 overflow-hidden rounded-tile bg-white">
          {(['basic', 'oxygen', 'icu'] as VanType[]).map((v) => {
            const on = van === v;
            const x = VANS[v === 'basic' && when === 'later' ? 'transfer' : v];
            return (
              <li key={v} className="not-first:border-t not-first:border-line">
                <button type="button" role="radio" aria-checked={on} onClick={() => { tap(); setVan(v); }} className={`flex w-full cursor-pointer items-center gap-3 p-3 text-left transition-colors ${on ? 'bg-red-tint' : ''}`}>
                  <Still id={v === 'basic' ? 'ambulance' : x.art} className="h-14 w-16 flex-none" />
                  <span className="min-w-0 flex-1 leading-snug"><span className="t-h3 block">{v === 'basic' ? L('Basic', 'बेसिक') : L(...x.name)}</span><span className="t-sm text-soft">{L(...x.line)}</span></span>
                  <span className="flex-none text-right font-bold">{rupee(fare(v === 'basic' && when === 'later' ? 'transfer' : v, km))}</span>
                  <span className={`grid size-7 flex-none place-items-center rounded-full ${on ? 'bg-red text-white' : 'shadow-[inset_0_0_0_2px_#8b98c4]'}`}>{on && <Icon i="check" size={17} weight={3.2} live />}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>
      <Section title={when === 'now' ? L('What has happened', 'क्या हुआ है') : L('What is it for', 'किस काम से')}>
        <div className="flex flex-wrap gap-2">{list.map((x) => { const on = says.includes(x[0]); return <button key={x[0]} type="button" aria-pressed={on} className="chip aria-pressed:bg-red" onClick={() => { tap(); setSays(on ? says.filter((y) => y !== x[0]) : [...says, x[0]]); }}>{on && <Icon i="check" size={18} live weight={3} />}{L(...x)}</button>; })}</div>
      </Section>
      {when === 'later' && <Section title={L('Which day', 'किस दिन')}><Days tone="red" value={date} from={firstDay()} n={12} onPick={(d) => { setDate(d); if (!slotsOn(d).includes(slot)) setSlot(slotsOn(d)[0]!); }} /><div className="mt-3"><Slots day={date} value={slot} onPick={setSlot} /></div></Section>}
      <Section title={to === 'home' ? L('Bring the patient home to', 'मरीज़ को इस घर लाना है') : L('Pick up from', 'यहाँ से लेना है')}><Where floors bad={bad} /></Section>
      <Section><Select<Hospital | 'home'> label={L('Take the patient to', 'मरीज़ को कहाँ ले जाना है')} value={to} onPick={setTo} items={[...(Object.keys(HOSPITALS) as Hospital[]).map((h) => ({ v: h, name: L(...placeName(h)) })), { v: 'home', name: L('Home, from S.N. Medical College', 'घर, एस.एन. मेडिकल कॉलेज से') }]} /></Section>
      <Section>
        <p className="mb-3 flex items-baseline justify-between"><span className="text-soft">{L(`About ${km} km by road`, `सड़क से क़रीब ${km} किमी`)}</span><span className="t-h1">{rupee(price)}</span></p>
        {when === 'now' && live ? <><LiveTrip /><p className="t-sm mt-2 text-center text-soft">{L('For a second van, call the shop.', 'दूसरी वैन के लिए दुकान को फ़ोन करें।')}</p></> : when === 'now' ? <Hold onDone={send} hint={L('Hold for one second, so it cannot happen by mistake', 'एक सेकंड दबाए रखें, ताकि ग़लती से न हो')}><Icon i="ambulance" />{L('Hold to send the ambulance', 'एम्बुलेंस के लिए दबाए रखें')}</Hold> : <button type="button" className="btn w-full btn-red" onClick={send}>{L('Book this trip', 'यह यात्रा बुक करें')}<Icon i="go" size={20} /></button>}
      </Section>
    </Screen>
  );
}

/* ---------- One trip, live ---------- */

const READY: { i: IconName; t: T2 }[] = [
  { i: 'door', t: ['Open the gate and switch on the outside light', 'गेट खोलें और बाहर की लाइट जलाएँ'] },
  { i: 'papers', t: ['Keep reports and medicines in one bag', 'रिपोर्ट और दवाएँ एक थैले में रखें'] },
  { i: 'person', t: ['Send someone to the road to wave', 'किसी को सड़क पर खड़ा करें'] },
  { i: 'phone', t: ['Keep this phone free for the driver', 'यह फ़ोन ड्राइवर के लिए ख़ाली रखें'] },
];

export function TripPage() {
  const { id = '' } = useParams();
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  useNow();
  const t = useStore((s) => s.trips.find((x) => x.id === id));
  if (!t) return <Screen><Field tone="red"><Bar title={L('Ambulance', 'एम्बुलेंस')} /></Field><Say id="ambulance" title={L('This trip is gone', 'यह यात्रा अब नहीं है')} action={<Go to="/ambulance" className="btn w-full btn-red">{L('Ambulance', 'एम्बुलेंस')}</Go>} /></Screen>;
  const v = VEHICLES.find((x) => x.id === t.vehicle);
  const by = v && TEAM[v.driver].name;
  const place = placeName(t.to);
  const way = legs(t);

  if (t.status === 'reached')
    return (
      <Screen className="bg-page" foot={<button type="button" className="btn w-full btn-navy" onClick={() => go('/home', 'tab', true)}>{L('Done', 'ठीक है')}</button>}>
        <Field tone="red" beats={[0.17, 0.5, 0.83]}>
          <Bar title={L('Reached', 'पहुँच गए')} sub={L(...place)} onBack={() => go('/ambulance', 'tab', true)} />
          <Still id="ambulance" eager className="mx-auto h-44 w-64" />
        </Field>
        <Section><Bill lines={[[L(`${VANS[t.van].name[0]} ambulance`, `${VANS[t.van].name[1]} एम्बुलेंस`), t.fare, L(`${t.km} km, ${v?.plate ?? ''}`, `${t.km} किमी, ${v?.plate ?? ''}`)]]} total={L('Fare', 'किराया')} note={L('Pay the driver, in cash or by UPI.', 'ड्राइवर को नकद या यूपीआई से दें।')} /></Section>
        <Section title={L('How was the ride?', 'यात्रा कैसी रही?')}>
          <div role="radiogroup" aria-label={L('Stars', 'सितारे')} className="flex justify-between rounded-tile bg-white p-2">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={t.rated === n} aria-label={L(`${n} of 5`, `5 में से ${n}`)} onClick={() => { tap(); act.rate(t.id, n); }} className={`icon-btn size-14 ${(t.rated ?? 0) >= n ? 'text-[#c98a00] [&_path]:fill-yellow' : 'text-[#8b98c4]'}`}><Icon i="star" size={34} live={t.rated === n && n} /></button>)}
          </div>
          {t.rated && <p role="status" className="mt-2.5 text-center font-semibold">{t.rated > 3 ? L('Thank you. We will tell the driver.', 'धन्यवाद। ड्राइवर को बता देंगे।') : L('Sorry about that. The shop will call you.', 'माफ़ कीजिए। दुकान आपको फ़ोन करेगी।')}</p>}
        </Section>
        <Section><Go to="/icu" className="relative flex min-h-28 items-center overflow-hidden rounded-tile bg-blue p-4 text-white"><span className="relative z-10 max-w-[11rem]"><span className="t-h3 block">{L('Coming home soon?', 'जल्दी घर आ रहे हैं?')}</span><span className="t-sm mt-1 block">{L('Get the bed and oxygen ready before that', 'उससे पहले बेड और ऑक्सीजन तैयार रखें')}</span></span><Still id="icu" className="absolute -right-2 -bottom-3 h-32 w-44" /></Go></Section>
      </Screen>
    );

  if (t.status === 'planned' || t.status === 'cancelled')
    return (
      <Screen foot={t.status === 'planned' && <Sure again={L('Tap again to cancel the trip', 'रद्द करने के लिए फिर छुएँ')} onDone={() => act.trip(t.id, 'cancelled')}>{L('Cancel the trip', 'यात्रा रद्द करें')}</Sure>}>
        <Field tone="red" beats={[0.5]}>
          <Bar title={t.status === 'planned' ? L('Trip booked', 'यात्रा बुक हो गई') : L('Trip cancelled', 'यात्रा रद्द')} onBack={() => go('/ambulance', 'tab', true)} />
          <div className="flex items-end pl-5"><p className="t-hero min-w-0 flex-1 pb-4">{t.status === 'planned' ? L(`${onDay(t.day ?? 0, 'en').replace(/^./, (c) => c.toUpperCase())}, ${t.slot}`, `${day(t.day ?? 0, lang)}, ${slotName(t.slot)[1]}`) : L('No van is coming', 'कोई वैन नहीं आ रही')}</p><Still id="ambulance" eager className="h-36 w-48" /></div>
        </Field>
        <Section><Bill lines={[[L(`${VANS[t.van].name[0]}, to ${place[0]}`, `${VANS[t.van].name[1]}, ${place[1]}`), t.fare, L(`${t.km} km from ${t.from}`, `${AREAS[t.from][1]} से ${t.km} किमी`)]]} total={L('Fare', 'किराया')} note={L('Pay the driver after the trip.', 'यात्रा के बाद ड्राइवर को दें।')} /></Section>
        {t.status === 'planned' && <Section><Notice i={v ? 'done' : 'clock'} tone={v ? 'green' : 'blue'}>{v && by ? L(`${by[0]} is coming with ${v.name[0]}, ${v.plate}.`, `${by[1]}, ${v.name[1]} ${v.plate} लेकर आएँगे।`) : L('The shop is choosing the van. You get a message.', 'दुकान वैन तय कर रही है। संदेश मिलेगा।')}</Notice></Section>}
      </Screen>
    );

  const p = tripPos(id)();
  const riding = t.status === 'riding';
  const leg = riding ? way.then : way.first;
  return (
    <main className="absolute inset-0 flex flex-col bg-page">
      <div className="relative min-h-0 flex-1">
        {t.status === 'finding' ? (
          <div className="absolute inset-0 grid place-items-center bg-red"><div className="relative grid place-items-center"><Crescents size={210} busy tone="#ffffff" /><Icon i="ambulance" size={64} live className="absolute text-white" /></div></div>
        ) : (
          <Suspense fallback={<div className="absolute inset-0 bg-[#c9d9f7]" />}>
            <MapLive key={riding ? 'b' : 'a'} className="absolute inset-0" ride={{ ...leg, van: 'ambulance', start: riding ? (t.to === 'home' ? 'hospital' : 'home') : 'shop', end: riding ? (t.to === 'home' ? 'home' : 'hospital') : t.to === 'home' ? 'hospital' : 'home', names: [riding ? L('Picked up', 'यहाँ से') : L('Shop', 'दुकान'), riding ? L(...place) : L('You', 'आप')] }} at={tripPos(id)} label={L('Ambulance on the map', 'नक्शे पर एम्बुलेंस')} />
          </Suspense>
        )}
        <MapBack dark={t.status === 'finding'} />
        <a href={callLink('108')} className="btn btn-sm absolute top-[calc(0.5rem+var(--top))] right-2 bg-white text-red-deep shadow-float"><Icon i="phone" size={19} />108</a>
      </div>
      <section className="z-10 -mt-6 max-h-[62%] flex-none overflow-y-auto rounded-t-[1.75rem] bg-page px-5 pt-5 pb-[calc(1rem+var(--bottom))] shadow-float">
        <h1 className="t-hero" aria-live="assertive">{L(...news(t))}</h1>
        {t.status !== 'finding' && <Pulse p={t.status === 'arrived' ? 1 : p} tone="var(--color-red)" h={28} className="mt-1" />}
        {v && by && (
          <div className="mt-3 flex items-center gap-3">
            <Face id={v.driver} />
            <div className="min-w-0 flex-1"><p className="t-h3">{L(...by)}</p><p className="t-sm text-soft">{L(`${v.name[0]}, ${v.plate}`, `${v.name[1]}, ${v.plate}`)}</p></div>
            <a className="icon-btn bg-red-tint text-red-deep" aria-label={L(`Call ${by[0]}`, `${by[1]} को फ़ोन`)} href={callLink(SHOP.phones[0])}><Icon i="phone" size={22} /></a>
            <a className="icon-btn bg-red-tint text-red-deep" aria-label={L('Share with family', 'परिवार को भेजें')} href={waLink(L(`Ambulance ${v.plate}, driver ${by[0]}, taking the patient to ${place[0]}. Shop: ${SHOP.phones[0]}`, `एम्बुलेंस ${v.plate}, ड्राइवर ${by[1]}, मरीज़ को ${place[1]} ले जा रहे हैं। दुकान: ${SHOP.phones[0]}`))} target="_blank" rel="noreferrer"><Icon i="share" size={22} /></a>
          </div>
        )}
        {t.status === 'arrived' && <button type="button" className="btn mt-4 w-full btn-red" onClick={() => { tap(); act.trip(t.id, 'riding'); }}><Icon i="ambulance" live />{L('Patient is in, we are leaving', 'मरीज़ अंदर हैं, हम निकल रहे हैं')}</button>}
        {!riding && t.status !== 'arrived' && <ul className="mt-4 grid gap-2">{READY.map((x) => <li key={x.t[0]} className="flex items-start gap-2.5 leading-snug"><Icon i={x.i} size={20} className="mt-0.5 text-red" />{L(...x.t)}</li>)}</ul>}
        <Go to="/card" className="btn btn-sm mt-4 w-full btn-tint-red"><Icon i="card" size={20} />{L('Show the medical card', 'मेडिकल कार्ड दिखाएँ')}</Go>
        {(t.status === 'finding' || t.status === 'assigned' || t.status === 'coming') && <div className="mt-2"><Sure again={L('Tap again to cancel', 'रद्द करने के लिए फिर छुएँ')} onDone={() => { act.trip(t.id, 'cancelled'); go('/ambulance', 'tab', true); }}>{L('Cancel', 'रद्द करें')}</Sure></div>}
        <p className="t-xs mt-3 text-soft"><SketchNote /></p>
      </section>
    </main>
  );
}
