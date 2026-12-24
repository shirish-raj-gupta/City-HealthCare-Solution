import { useState } from 'react';
import { useParams } from 'react-router';
import { renderSVG } from 'uqr';
import { HOURS, SERVICES, SHIFTS, SHOP } from '../data/catalog';
import type { ServiceId, Shift } from '../data/catalog';
import { STAFF, TEAM } from '../data/seed';
import { act, useStore } from '../data/store';
import type { Care as CareT, CareNote, Patient, StaffId } from '../data/types';
import { callLink, cheer, waLink } from '../lib/device';
import { ago, day, days, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { carePrice, clash } from '../logic/rules';
import { Icon } from '../ui/icons';
import { Bar, Choose, Days, Field, Go, Money, Notice, Say, Screen, Section, Sheet, Stepper, Still, Text, useGo } from '../ui/kit';
import { Face, List, Row, Where } from '../ui/parts';
import { TabHead, Tools } from '../ui/shell';

/* ---------- Who is with the patient ---------- */

export const MOOD: Record<CareNote['mood'], T2> = { good: ['Better today', 'आज बेहतर'], same: ['Same as before', 'पहले जैसा'], low: ['Low today', 'आज कमज़ोर'] };

export function NoteCard({ n, by, first }: { n: CareNote; by?: T2; first?: boolean }) {
  const L = useL();
  const lang = useLang();
  const facts = [n.bp && [L('BP', 'बीपी'), n.bp], n.sugar && [L('Sugar', 'शुगर'), n.sugar], n.temp && [L('Temperature', 'बुख़ार'), `${n.temp}°F`]].filter((x): x is string[] => !!x);
  return (
    <li className="p-4 not-first:border-t not-first:border-line">
      <p className="flex items-center gap-2 font-bold text-plum"><Icon i={n.mood} size={23} live={first} />{L(...MOOD[n.mood])}<span className="t-sm ml-auto font-medium text-soft">{ago(n.at, lang)}</span></p>
      {n.text[0] && <p className="mt-1.5 leading-snug">{L(...n.text)}</p>}
      {facts.length > 0 && <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{facts.map(([k, v]) => <div key={k} className="flex items-baseline gap-1.5"><dt className="t-sm text-soft">{k}</dt><dd className="text-[1.0625rem] font-bold tabular-nums">{v}</dd></div>)}</dl>}
      {by && <p className="t-sm mt-1.5 text-soft">{L(`Written by ${by[0]}`, `${by[1]} ने लिखा`)}</p>}
    </li>
  );
}

const running = (c: CareT) => c.start <= 0 && c.start + c.days > 0;

export function Care() {
  const L = useL();
  const s = useStore();
  const mine = s.care.filter((c) => c.mine && c.start + c.days > 0).sort((a, b) => a.start - b.start);
  const now = mine.find((c) => running(c) && c.staff);
  const later = mine.filter((c) => c !== now);
  const who = s.patient.call;
  const by = now && TEAM[now.staff!].name;
  const until = now && ({ '12d': ['until 8 PM', 'रात 8 बजे तक'], '12n': ['until 8 AM', 'सुबह 8 बजे तक'], '24': ['all day', 'पूरे दिन'], visit: ['today', 'आज'] } as const)[now.shift];
  const left = now ? now.start + now.days - 1 : 0;
  return (
    <Screen>
      {now && by && until ? (
        <Field tone="plum" beats={[0.16]} figure={<Still id={now.staff!} eager className="-mb-4 h-52 w-44" />}>
          <div className="relative z-10 flex justify-end pt-2 pr-2"><Tools /></div>
          <div className="relative z-10 -mt-3 min-h-44 pl-5">
            <div className="max-w-[12.5rem]">
              <h1 className="t-hero">{L(`${by[0]} is with ${who[0] || 'the patient'}`, `${by[1]} ${who[1] || 'मरीज़'} के पास हैं`)}</h1>
              <p className="mt-1.5 leading-snug">{L(`${until[0].replace(/^./, (c) => c.toUpperCase())}. ${left ? `${left} more ${left === 1 ? 'day' : 'days'}.` : 'Last day today.'}`, `${until[1]}। ${left ? `${days(left)[1]} और।` : 'आज आख़िरी दिन।'}`)}</p>
              <a className="btn btn-sm mt-3 bg-white text-plum" href={callLink(SHOP.phones[0])}><Icon i="phone" size={19} />{L(`Call ${by[0]}`, `${by[1]} को फ़ोन`)}</a>
            </div>
          </div>
        </Field>
      ) : (
        <TabHead tone="plum" title={L('Care at home', 'घर पर देखभाल')} sub={L('Nurses and attendants who come to you, day or night.', 'नर्स और अटेंडेंट आपके घर आते हैं, दिन हो या रात।')} beats={[0.16]} />
      )}

      {now && now.notes.length > 0 && (
        <Section title={L(who[0] ? `How ${who[0]} is doing` : 'How the patient is doing', who[1] ? `${who[1]} कैसे हैं` : 'मरीज़ कैसे हैं')}>
          <List>{now.notes.slice(0, 3).map((n, i) => <NoteCard key={n.at} n={n} by={by} first={!i} />)}</List>
        </Section>
      )}
      {later.length > 0 && (
        <Section title={L('Coming next', 'आगे')}>
          <List>{later.map((c) => <Row key={c.id} {...(c.staff ? { face: c.staff } : { i: 'clock' as const, tone: 'plum' as const })} title={c.staff ? L(...TEAM[c.staff].name) : L(...SERVICES[c.service].name)} sub={L(`${c.start <= 0 ? 'Now' : day(c.start, 'en')}, ${days(c.days)[0]}. ${SHIFTS[c.shift].time[0]}${c.staff ? '' : '. The shop is choosing someone'}`, `${c.start <= 0 ? 'अभी' : day(c.start, 'hi')}, ${days(c.days)[1]}। ${SHIFTS[c.shift].time[1]}${c.staff ? '' : '। दुकान चुन रही है'}`)} />)}</List>
        </Section>
      )}

      <Section title={L('Book someone', 'किसी को बुलाएँ')}>
        <List>{(Object.keys(SERVICES) as ServiceId[]).map((id) => { const v = SERVICES[id]; const p = Math.min(...Object.values(v.price)); return <Row key={id} art={v.art} to={`/care/${id}`} title={L(...v.name)} sub={<>{L(...v.line)}<span className="mt-0.5 block font-semibold text-navy">{L(`From ${rupee(p)} a day`, `${rupee(p)} रोज़ से`)}</span></>} />; })}</List>
      </Section>
      <Section title={L('Also at home', 'घर पर ये भी')}>
        <List>
          <Row art="sample" to="/medicines?tab=tests" title={L('Blood sample at home', 'घर पर ख़ून की जाँच')} sub={L('Someone comes in the morning', 'सुबह घर आकर सैंपल लेंगे')} />
          <Row art="medicines" to="/medicines" title={L('Medicines and supplies', 'दवा और सामान')} sub={L('Send a photo of the prescription', 'पर्ची की फ़ोटो भेजें')} />
        </List>
      </Section>
      <Section>
        <Go to="/card" className="flex min-h-20 items-center gap-4 rounded-tile bg-red px-4 text-white active:bg-red-deep">
          <Icon i="card" size={30} /><span className="min-w-0 flex-1"><span className="t-h3 block">{L('Medical card', 'मेडिकल कार्ड')}</span><span className="t-sm">{L('Blood group, allergies and doctor, ready to show', 'ब्लड ग्रुप, एलर्जी और डॉक्टर, दिखाने के लिए तैयार')}</span></span><Icon i="next" size={20} />
        </Go>
      </Section>
    </Screen>
  );
}

/* ---------- Booking a person ---------- */

export function ServicePage() {
  const { service = '' } = useParams();
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const s = useStore();
  const v = SERVICES[service as ServiceId];
  const hours = HOURS.filter((x) => v?.price[x]);
  const [shift, setShift] = useState<Shift>(hours[0] ?? '12d');
  const [start, setStart] = useState(1);
  const [n, setN] = useState(3);
  const [helps, setHelps] = useState<number[]>([0]);
  const [made, setMade] = useState<CareT>();
  const [bad, setBad] = useState(false);
  if (!v) return <Screen><Field tone="plum"><Bar title={L('Care', 'देखभाल')} /></Field><Say id="nurse" title={L('We do not have that service', 'यह सेवा हमारे पास नहीं है')} action={<Go to="/care" className="btn w-full btn-plum">{L('All care', 'सारी सेवाएँ')}</Go>} /></Screen>;
  if (made) {
    const by = made.staff && TEAM[made.staff].name;
    return (
      <Screen className="bg-white" foot={<button type="button" className="btn w-full btn-plum" onClick={() => go('/care', 'tab', true)}>{L('Done', 'ठीक है')}</button>}>
        <Field tone="plum" beats={[0.17, 0.5, 0.83]}><div className="grid h-72 place-items-end overflow-hidden"><Still id={v.art} eager className="drop mx-auto h-60 w-60" /></div></Field>
        <div className="up px-5" role="status">
          <h1 className="t-hero">{by ? L(`${by[0]} is coming`, `${by[1]} का आना तय है`) : L('We have your booking', 'बुकिंग मिल गई')}</h1>
          <p className="mt-1.5 text-[1.0625rem]">{by ? L(`From ${onDay(made.start, 'en')} for ${days(made.days)[0]}, ${SHIFTS[made.shift].time[0].replace(/^[AS]/, (c) => c.toLowerCase())}.`, `${day(made.start, lang)} से ${days(made.days)[1]}, ${SHIFTS[made.shift].time[1]}।`) : L('Everyone is on duty for those dates. The shop is finding someone and will tell you.', 'इन दिनों सब ड्यूटी पर हैं। दुकान किसी को ढूँढ रही है, आपको बताएगी।')}</p>
        </div>
      </Screen>
    );
  }
  const price = carePrice(v.id, shift, n);
  const freeOn = (d: number) => STAFF.filter((id) => TEAM[id].role === v.role && !s.blocked.includes(id) && !clash(s.care, id, TEAM[id].off, d, n, shift));
  const free = freeOn(start);
  const soonest = free.length ? undefined : Array.from({ length: 12 }, (_, d) => d).find((d) => freeOn(d).length);
  const book = () => {
    if (!s.address.line.trim()) return setBad(true);
    setMade(act.bookCare({ service: v.id, shift, start, days: n, helps }));
    cheer();
  };
  return (
    <Screen foot={<div className="flex items-center gap-4"><p className="min-w-0 flex-1 leading-tight"><Money n={price} className="t-h1 block" /><span className="t-sm text-soft">{L(`for ${days(n)[0]}`, `${days(n)[1]} के`)}</span></p><button type="button" className="btn min-w-40 btn-plum" onClick={book}>{L('Book', 'बुक करें')}<Icon i="go" size={20} /></button></div>}>
      <Field tone="plum" beats={[0.16]} figure={<Still id={v.art} eager className={v.art === 'physio' ? 'h-44 w-44' : '-mb-4 h-54 w-46'} />}>
        <Bar />
        <div className="relative z-10 -mt-3 min-h-38 pl-5">
          <div className="max-w-[12.25rem]"><h1 className="t-hero">{L(...v.name)}</h1><p className="mt-1.5 text-[1.0625rem] leading-snug">{L(...v.line)}</p></div>
        </div>
      </Field>
      {hours.length > 1 && (
        <Section title={L('Which hours', 'किस समय')}><Choose tone="plum" label={L('Which hours', 'किस समय')} value={shift} onPick={setShift} items={hours.map((x) => ({ v: x, name: { '12d': L('Day', 'दिन'), '12n': L('Night', 'रात'), '24': L('24 hours', '24 घंटे'), visit: '' }[x], sub: x === '24' ? L('Stays with you', 'घर पर रहेंगे') : L(...SHIFTS[x].time) }))} /></Section>
      )}
      <Section title={L('From', 'कब से')}><Days tone="plum" value={start} onPick={setStart} n={12} /></Section>
      <Section>
        <div className="flex items-center justify-between rounded-ctl bg-white py-1.5 pr-1.5 pl-4"><span className="font-semibold">{L('How long', 'कितने दिन')}</span><Stepper label={L('Days', 'दिन')} value={n} min={1} max={60} onChange={setN} text={L(...days(n))} /></div>
        <div className="mt-3 flex items-center gap-3">
          {free.length > 0 && <span className="flex -space-x-3">{free.slice(0, 3).map((id: StaffId) => <Face key={id} id={id} className="size-11 ring-2 ring-page" />)}</span>}
          <p className="leading-snug">{free.length ? L(`${free.map((id) => TEAM[id].name[0]).join(' or ')} can come on these days.`, `${free.map((id) => TEAM[id].name[1]).join(' या ')} इन दिनों आ सकते हैं।`) : L('Everyone is on duty on some of these days. You can still book, and the shop finds someone.', 'इन दिनों में सब कहीं ड्यूटी पर हैं। फिर भी बुक करें, दुकान किसी को ढूँढेगी।')}</p>
        </div>
        {soonest !== undefined && <button type="button" className="btn btn-sm mt-2.5 w-full btn-tint-plum" onClick={() => setStart(soonest)}><Icon i="calendar" size={19} />{L(`${TEAM[freeOn(soonest)[0]!].name[0]} is free from ${onDay(soonest, 'en')}`, `${TEAM[freeOn(soonest)[0]!].name[1]} ${day(soonest, 'hi')} से ख़ाली हैं`)}</button>}
      </Section>
      <Section title={L('What help is needed', 'किस काम में मदद')}>
        <div className="flex flex-wrap gap-2">{v.helps.map((h, i) => { const on = helps.includes(i); return <button key={h[0]} type="button" aria-pressed={on} className="chip aria-pressed:bg-plum" onClick={() => setHelps(on ? helps.filter((x) => x !== i) : [...helps, i])}>{on && <Icon i="check" size={18} live weight={3} />}{L(...h)}</button>; })}</div>
      </Section>
      <Section title={L('At this address', 'इस पते पर')}><Where bad={bad} /></Section>
      <Section><Notice i="info" tone="plum">{L('Same person every day, as far as possible. If you want a change, just call.', 'जहाँ तक हो सके, रोज़ वही व्यक्ति आएँगे। बदलना हो तो फ़ोन करें।')}</Notice></Section>
    </Screen>
  );
}

/* ---------- Medical card ---------- */

export function MedicalCard() {
  const L = useL();
  const p = useStore((s) => s.patient);
  const phone = useStore((s) => s.address.phone);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(p);
  const text = `${p.name[0]}, ${p.age}\nBlood: ${p.blood}\nConditions: ${p.conditions[0]}\nAllergies: ${p.allergies[0]}\nMedicines: ${p.medicines[0]}\nDoctor: ${p.doctor[0]}`;
  const put = (k: 'name' | 'conditions' | 'allergies' | 'medicines' | 'doctor') => ({ value: L(...f[k]), onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: [e.target.value, e.target.value] } as Patient) });
  const lines: [string, string, boolean?][] = [
    [L('Allergies', 'एलर्जी'), L(...p.allergies), true], [L('Conditions', 'बीमारी'), L(...p.conditions)], [L('Takes daily', 'रोज़ की दवा'), L(...p.medicines)], [L('Doctor', 'डॉक्टर'), L(...p.doctor)],
    [L('Family contact', 'परिवार का नंबर'), p.contact || phone || L('Not added', 'नहीं जोड़ा')],
  ];
  return (
    <Screen foot={<div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-tint-red" onClick={() => { setF(p); setEdit(true); }}><Icon i="pen" size={20} />{L('Change', 'बदलें')}</button><a className="btn btn-red" href={waLink(text)} target="_blank" rel="noreferrer"><Icon i="share" size={20} />{L('Share', 'भेजें')}</a></div>}>
      <Field tone="red" beats={[0.5]}>
        <Bar title={L('Medical card', 'मेडिकल कार्ड')} />
        <div className="flex items-end justify-between gap-4 px-5 pt-3">
          <div className="min-w-0"><p className="t-hero">{L(...p.name)}</p><p className="mt-1 text-[1.0625rem]">{L(`${p.age} years old`, `${p.age} साल`)}</p></div>
          <p className="flex-none text-right"><span className="block text-[3.5rem] leading-[0.85] font-extrabold [font-stretch:84%]">{p.blood}</span><span className="t-sm mt-1.5 block">{L('Blood group', 'ब्लड ग्रुप')}</span></p>
        </div>
      </Field>
      <Section>
        <dl className="rounded-tile bg-white px-4 py-1.5">{lines.map(([k, v, hot]) => <div key={k} className="py-3 not-first:border-t not-first:border-line"><dt className="t-sm text-soft">{k}</dt><dd className={`text-[1.0625rem] leading-snug font-bold ${hot ? 'text-red-deep' : ''}`}>{v}</dd></div>)}</dl>
      </Section>
      <Section title={L('For the ambulance crew', 'एम्बुलेंस वालों के लिए')}>
        <div className="flex items-center gap-4 rounded-tile bg-white p-4">
          <div className="size-28 flex-none [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: renderSVG(text, { border: 0, blackColor: '#0b1f5c' }) }} />
          <p className="leading-snug">{L('Any phone camera can read this card from here. It works without internet.', 'किसी भी फ़ोन का कैमरा यहाँ से कार्ड पढ़ सकता है। इंटरनेट नहीं चाहिए।')}</p>
        </div>
      </Section>
      <Sheet open={edit} onClose={() => setEdit(false)} title={L('Change the card', 'कार्ड बदलें')} foot={<button type="button" className="btn w-full btn-red" onClick={() => { act.patient(f); setEdit(false); cheer(); }}>{L('Save', 'सेव करें')}</button>}>
        <div className="space-y-4">
          <Text label={L('Name', 'नाम')} {...put('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Text label={L('Age', 'उम्र')} inputMode="numeric" value={f.age || ''} onChange={(e) => setF({ ...f, age: Number(e.target.value.replace(/\D/g, '').slice(0, 3)) })} />
            <Text label={L('Blood group', 'ब्लड ग्रुप')} value={f.blood} maxLength={3} onChange={(e) => setF({ ...f, blood: e.target.value.toUpperCase() })} />
          </div>
          <Text label={L('Allergies', 'एलर्जी')} {...put('allergies')} />
          <Text label={L('Conditions', 'बीमारी')} {...put('conditions')} />
          <Text label={L('Daily medicines', 'रोज़ की दवा')} {...put('medicines')} />
          <Text label={L('Doctor', 'डॉक्टर')} {...put('doctor')} />
          <Text label={L('Family contact', 'परिवार का नंबर')} type="tel" inputMode="numeric" maxLength={10} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value.replace(/\D/g, '') })} />
        </div>
      </Sheet>
    </Screen>
  );
}
