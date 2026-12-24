import { useState } from 'react';
import { AREAS } from '../data/agra';
import { SERVICES, SHIFTS } from '../data/catalog';
import { STAFF, TEAM } from '../data/seed';
import { act, useStore } from '../data/store';
import type { Care, CareNote } from '../data/types';
import { MOOD, NoteCard } from '../family/Care';
import { cheer, tap } from '../lib/device';
import { clock, day, days } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { onDuty } from '../logic/rules';
import { Icon } from '../ui/icons';
import { Field, Go, Notice, Say, Screen, Section, Text } from '../ui/kit';
import { Facts, List, Row } from '../ui/parts';
import { TabHead, Tools } from '../ui/shell';
import { CARERS } from './Today';

const QUICK: T2[] = [['Ate well', 'ठीक से खाया'], ['Slept well', 'अच्छी नींद ली'], ['Medicines given', 'दवाएँ दे दीं'], ['Dressing changed', 'पट्टी बदली'], ['Walked a little', 'थोड़ा चले'], ['Bathed', 'नहलाया'], ['Oxygen checked', 'ऑक्सीजन जाँची']];

/** Nurses and attendants: who they are with, and the note the family reads. */
export function Duty() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const me = TEAM[s.staff];
  const now = onDuty(s.care, s.staff, 0);
  const next = s.care.filter((c) => c.staff === s.staff && c.start > 0).sort((a, b) => a.start - b.start);
  if (!CARERS.includes(me.role))
    return (
      <Screen>
        <TabHead tone="plum" title={L('Duty', 'ड्यूटी')} sub={L(`${me.name[0]} works on deliveries. This page is for nurses and attendants.`, `${me.name[1]} डिलीवरी का काम देखते हैं। यह पेज नर्स और अटेंडेंट के लिए है।`)} />
        <Section title={L('See a nurse’s day', 'नर्स का दिन देखें')}><List>{STAFF.filter((id) => CARERS.includes(TEAM[id].role)).map((id) => { const c = onDuty(s.care, id, 0); return <Row key={id} face={id} title={L(...TEAM[id].name)} sub={c ? L(`With ${c.who[0]}`, `${c.who[1]} के यहाँ`) : L('No duty today', 'आज ड्यूटी नहीं')} onTap={() => act.as(id)} />; })}</List></Section>
      </Screen>
    );
  return (
    <Screen>
      {now ? <Now c={now} key={now.id} /> : (
        <>
          <TabHead tone="plum" title={L('No duty today', 'आज ड्यूटी नहीं')} sub={L('Rest well. Your next shifts are below.', 'आराम करें। अगली ड्यूटी नीचे है।')} />
          {next.length === 0 && <Say id="calendar" title={L('Nothing planned yet', 'अभी कुछ तय नहीं')}>{L('The shop will message you when a family needs you.', 'ज़रूरत पड़ने पर दुकान से संदेश आएगा।')}</Say>}
        </>
      )}
      {next.length > 0 && <Section title={L('Your next shifts', 'आपकी अगली ड्यूटी')}><List>{next.map((c) => <Row key={c.id} i="calendar" tone="plum" title={`${day(c.start, lang)}, ${L(...days(c.days))}`} sub={`${L(...c.who)}, ${L(c.area, AREAS[c.area][1])}. ${L(...SHIFTS[c.shift].time)}`} />)}</List></Section>}
    </Screen>
  );
}

function Now({ c }: { c: Care }) {
  const L = useL();
  const p = useStore((s) => s.patient);
  const who: T2 = c.mine ? p.name : c.who;
  const [mood, setMood] = useState<CareNote['mood']>('good');
  const [said, setSaid] = useState<string[]>([]);
  const [f, setF] = useState({ bp: '', sugar: '', temp: '', text: '' });
  const [bad, setBad] = useState(false);
  const put = (k: 'bp' | 'sugar' | 'temp') => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value.replace(k === 'bp' ? /[^\d/]/g : /[^\d.]/g, '').slice(0, 7) });
  const send = () => {
    const picked = QUICK.filter((q) => said.includes(q[0]));
    if (!picked.length && !f.text.trim() && !f.bp && !f.sugar && !f.temp) return setBad(true);
    const line = (i: 0 | 1, end: string) => [...picked.map((q) => q[i]), f.text.trim()].filter(Boolean).map((x) => x.replace(/[.।]$/, '')).join(`${end} `);
    const [en, hi] = [line(0, '.'), line(1, '।')];
    act.careNote(c.id, { mood, text: [en && `${en}.`, hi && `${hi}।`], bp: f.bp || undefined, sugar: f.sugar || undefined, temp: f.temp || undefined });
    cheer();
    setSaid([]);
    setF({ bp: '', sugar: '', temp: '', text: '' });
    setBad(false);
  };
  return (
    <>
      <Field tone="plum" beats={c.checkedIn ? [0.2, 0.5, 0.8] : [0.2]}>
        <div className="flex items-start gap-3 pt-2 pr-2 pl-5"><h1 className="t-hero min-w-0 flex-1 pt-1.5">{L(...who)}</h1><Tools /></div>
        <p className="px-5 text-[1.0625rem] leading-snug">{L(c.area, AREAS[c.area][1])}. {L(...SHIFTS[c.shift].time)}</p>
        <div className="px-4 pt-4">
          {c.checkedIn ? (
            <div className="flex items-center gap-3 rounded-ctl bg-white/14 py-1.5 pr-1.5 pl-4"><Icon i="done" live className="text-yellow" /><span className="min-w-0 flex-1 font-semibold">{L(`On duty since ${clock(c.checkedIn)}`, `${clock(c.checkedIn, 'hi')} से ड्यूटी पर`)}</span><button type="button" className="btn btn-sm bg-white text-plum" onClick={() => { tap(); act.clockIn(c.id); }}>{L('Finish', 'ख़त्म')}</button></div>
          ) : <button type="button" className="btn w-full bg-white text-plum" onClick={() => { cheer(); act.clockIn(c.id); }}><Icon i="pin" size={21} />{L('I have reached the home', 'घर पहुँच चुके हैं')}</button>}
        </div>
      </Field>

      <Section title={L('Write today’s note', 'आज का नोट लिखें')}>
        <div className="space-y-4 rounded-tile bg-white p-4">
          <div role="radiogroup" aria-label={L('How is the patient', 'मरीज़ कैसे हैं')} className="grid grid-cols-3 gap-2">
            {(Object.keys(MOOD) as CareNote['mood'][]).map((m) => <button key={m} type="button" role="radio" aria-checked={mood === m} onClick={() => { tap(); setMood(m); }} className={`flex min-h-21 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-ctl px-1 text-center text-[0.9375rem] leading-tight font-semibold transition-colors ${mood === m ? 'bg-plum text-white' : 'bg-page'}`}><Icon i={m} size={28} live={mood === m && m} />{L(...MOOD[m])}</button>)}
          </div>
          <div className="flex flex-wrap gap-2">{QUICK.map((q) => { const on = said.includes(q[0]); return <button key={q[0]} type="button" aria-pressed={on} className="chip bg-page aria-pressed:bg-plum" onClick={() => { tap(); setSaid(on ? said.filter((x) => x !== q[0]) : [...said, q[0]]); }}>{on && <Icon i="check" size={17} weight={3} live />}{L(...q)}</button>; })}</div>
          <div className="grid grid-cols-3 gap-2">
            <Text label={L('BP', 'बीपी')} inputMode="text" placeholder="120/80" value={f.bp} onChange={put('bp')} />
            <Text label={L('Sugar', 'शुगर')} inputMode="numeric" placeholder="110" value={f.sugar} onChange={put('sugar')} />
            <Text label={L('Temp °F', 'बुख़ार °F')} inputMode="decimal" placeholder="98.6" value={f.temp} onChange={put('temp')} />
          </div>
          <Text area label={L('Anything else', 'और कुछ')} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
          {bad && <p role="alert" className="t-sm font-semibold text-red-deep">{L('Tap a line or write a reading first.', 'पहले कोई बात चुनें या रीडिंग लिखें।')}</p>}
          <button type="button" className="btn btn-plum w-full" onClick={send}><Icon i="send" size={21} />{L('Send to the family', 'परिवार को भेजें')}</button>
        </div>
      </Section>

      {c.notes.length > 0 && <Section title={L('Earlier notes', 'पहले के नोट')}><List>{c.notes.slice(0, 3).map((n) => <NoteCard key={n.at} n={n} />)}</List></Section>}

      <Section title={L('Know the patient', 'मरीज़ को जानें')}>
        {c.mine ? (
          <>
            <Notice i="warn" tone="red">{L(`Allergic to ${p.allergies[0]}`, `${p.allergies[1]} से एलर्जी`)}</Notice>
            <Facts className="mt-2" rows={[[L('Age', 'उम्र'), p.age], [L('Blood group', 'ब्लड ग्रुप'), p.blood], [L('Has', 'बीमारी'), L(...p.conditions)], [L('Takes daily', 'रोज़ की दवा'), L(...p.medicines)]]} />
            <Go to="/card" className="btn btn-tint-red mt-2 w-full"><Icon i="card" size={20} />{L('Open the medical card', 'मेडिकल कार्ड खोलें')}</Go>
          </>
        ) : <Facts rows={[[L('Needs', 'ज़रूरत'), L(...SERVICES[c.service].name)], [L('Help with', 'किसमें मदद'), c.helps.map((h) => L(...SERVICES[c.service].helps[h]!)).join(', ')]]} />}
      </Section>
    </>
  );
}
