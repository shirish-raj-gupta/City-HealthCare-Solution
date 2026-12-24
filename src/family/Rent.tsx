import { Suspense, lazy, useDeferredValue, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { KINDS, MACHINES, NEEDS, PLANS, SHOP } from '../data/catalog';
import type { KindId, Need, PlanId } from '../data/catalog';
import { act, monthPrice, useStore } from '../data/store';
import type { State } from '../data/store';
import { callLink, waLink } from '../lib/device';
import { day, low, onDay, rupee, weekday } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { backOn, planPrice, stock } from '../logic/rules';
import { machinesFor } from '../logic/words';
import { Icon } from '../ui/icons';
import { Bar, Choose, Field, Go, Money, Notice, Say, Screen, Section, Still, Tag, useGo } from '../ui/kit';
import { List, Listen, Steps } from '../ui/parts';
import { TabHead } from '../ui/shell';

const Viewer = lazy(() => import('../three/Viewer'));

/** How soon the family can have one, from the shop's real stock. */
export function availability(s: Pick<State, 'units' | 'rentals'>, kind: KindId): { tone: 'green' | 'amber' | 'blue'; text: (lang: 'en' | 'hi') => string; short: (lang: 'en' | 'hi') => string; days: number } {
  const c = stock(s.units, s.rentals, kind);
  if (!c.total) return { tone: 'blue', days: 1, text: (l) => (l === 'hi' ? 'एक दिन में मँगवा देंगे' : 'Arranged within a day'), short: (l) => (l === 'hi' ? 'एक दिन में' : 'In a day') };
  if (c.free > 1) return { tone: 'green', days: 0, text: (l) => (l === 'hi' ? `आज ${c.free} ख़ाली` : `${c.free} free today`), short: (l) => (l === 'hi' ? `${c.free} ख़ाली` : `${c.free} free`) };
  if (c.free === 1) return { tone: 'amber', days: 0, text: (l) => (l === 'hi' ? 'सिर्फ़ 1 बची' : 'Last one left'), short: (l) => (l === 'hi' ? '1 बची' : '1 left') };
  const b = backOn(s.units, s.rentals, kind) ?? 1;
  return { tone: 'amber', days: b, text: (l) => (l === 'hi' ? `${day(b, 'hi')} से मिलेगी` : `Free from ${onDay(b, 'en')}`), short: (l) => (l === 'hi' ? `${weekday(b, 'hi')} से` : `From ${weekday(b, 'en')}`) };
}

export const startsAt = (s: Pick<State, 'prices'>, kind: KindId) => Math.min(...MACHINES[kind].options.map((o) => monthPrice(s, kind, o.id)));

/* ---------- Every machine ---------- */

export function Rent() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const [q, setQ] = useState('');
  const [need, setNeed] = useState<Need>();
  const text = useDeferredValue(q);
  const found = text.trim().length > 1 ? machinesFor(text) : undefined;
  const groups = found ? [{ id: 'found', name: L('What fits', 'जो काम आएगा'), kinds: found }] : (Object.keys(NEEDS) as Need[]).filter((n) => !need || n === need).map((n) => ({ id: n, name: L(...NEEDS[n]), kinds: KINDS.filter((k) => MACHINES[k].need === n) }));
  return (
    <Screen>
      <TabHead tone="blue" title={L('Equipment', 'मशीनें')} sub={L('Brought home, fitted and explained, anywhere in Agra.', 'पूरे आगरा में घर लाकर लगाते और सिखाते हैं।')}>
        <div className="px-4 pt-4">
          <label className="relative block">
            <span className="sr-only">{L('Search by machine or trouble', 'मशीन या तकलीफ़ से खोजें')}</span>
            <Icon i="search" size={22} className="absolute top-1/2 left-4 -translate-y-1/2 text-blue" />
            <input type="search" enterKeyHint="search" className="input pl-12 shadow-none [&::-webkit-search-cancel-button]:hidden" placeholder={L('Machine, or what is wrong', 'मशीन या तकलीफ़ लिखें')} value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <button type="button" className="icon-btn absolute top-0.5 right-0.5 text-soft" aria-label={L('Clear search', 'मिटाएँ')} onClick={() => setQ('')}><Icon i="close" size={20} /></button>}
          </label>
        </div>
        <div className="scroll-x mt-3 gap-2 px-4 pb-1">
          {([undefined, ...(Object.keys(NEEDS) as Need[])]).map((n) => (
            <button key={n ?? 'all'} type="button" aria-pressed={!found && need === n} onClick={() => { setNeed(n); setQ(''); }} className="chip bg-white/16 text-white aria-pressed:bg-white aria-pressed:text-navy">{n ? L(...NEEDS[n]) : L('All', 'सभी')}</button>
          ))}
        </div>
      </TabHead>
      {found?.length === 0 ? (
        <Say id="papers" title={L('Nothing by that name', 'इस नाम से कुछ नहीं मिला')} action={<><Go to="/ask" className="btn btn-blue w-full">{L('Ask Saathi', 'साथी से पूछें')}</Go><a className="btn mt-2 w-full btn-tint" href={callLink(SHOP.phones[0])}><Icon i="phone" size={20} />{L('Call the shop', 'दुकान को फ़ोन करें')}</a></>}>
          {L('Try what the doctor wrote, or what is troubling the patient.', 'डॉक्टर ने जो लिखा है या मरीज़ की तकलीफ़ लिखकर देखें।')}
        </Say>
      ) : (
        groups.map((g) => (
          <Section key={g.id} title={g.name}>
            <List>{g.kinds.map((k) => <Line key={k} kind={k} s={s} lang={lang} />)}</List>
          </Section>
        ))
      )}
      {!found && (
        <Section>
          <Go to="/icu" className="relative flex min-h-30 items-center overflow-hidden rounded-tile bg-blue p-4 text-white active:bg-blue-deep">
            <span className="relative z-10 max-w-[10rem]"><span className="t-h2 block">{L('Need the whole room?', 'पूरा कमरा चाहिए?')}</span><span className="t-sm mt-1 block">{L('Build a home ICU and book it once', 'घर पर आईसीयू सजाएँ, एक बार में बुक करें')}</span></span>
            <Still id="icu" className="absolute -right-2 -bottom-3 h-34 w-46" />
          </Go>
        </Section>
      )}
    </Screen>
  );
}

function Line({ kind, s, lang }: { kind: KindId; s: State; lang: 'en' | 'hi' }) {
  const L = useL();
  const m = MACHINES[kind];
  const a = availability(s, kind);
  return (
    <li className="relative flex items-center gap-3.5 p-3 not-first:border-t not-first:border-line has-[.stretch-link:active]:bg-blue-tint/60">
      <Still id={kind} className="size-20 flex-none rounded-2xl bg-blue-tint p-1.5" />
      <div className="min-w-0 flex-1">
        {/* The picture grows into the 3D machine on the next screen. */}
        <Go to={`/rent/${kind}`} className="t-h3 stretch-link block" onClick={(e) => { const img = e.currentTarget.closest('li')?.querySelector('img'); if (img) img.style.viewTransitionName = 'machine'; }}>{L(...m.name)}</Go>
        <p className="t-sm mt-0.5 line-clamp-2 text-soft">{L(...m.line)}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {m.enquire ? <span className="font-bold">{L('Ask for a quote', 'दाम पूछें')}</span> : <span className="leading-none"><span className="text-[1.0625rem] font-extrabold">{rupee(startsAt(s, kind))}</span><span className="t-sm"> {L('a month', 'महीना')}</span></span>}
          {!m.enquire && <Tag tone={a.tone}>{a.short(lang)}</Tag>}
        </div>
      </div>
    </li>
  );
}

/* ---------- One machine ---------- */

export function MachinePage() {
  const { kind = '' } = useParams();
  const L = useL();
  const lang = useLang();
  const nav = useNavigate();
  const { go } = useGo();
  const s = useStore();
  const m = MACHINES[kind as KindId];
  const [option, setOption] = useState(m?.options[0]!.id ?? '');
  const [plan, setPlan] = useState<PlanId>('m1');
  if (!m) return <Screen><Field tone="blue"><Bar title={L('Equipment', 'मशीनें')} /></Field><Say id="papers" title={L('We do not have that one', 'यह मशीन हमारे पास नहीं है')} action={<button type="button" className="btn btn-blue w-full" onClick={() => void nav('/rent', { replace: true })}>{L('See all equipment', 'सारी मशीनें देखें')}</button>} /></Screen>;

  const o = m.options.find((x) => x.id === option) ?? m.options[0]!;
  const month = monthPrice(s, m.id, o.id);
  const price = planPrice(month, plan);
  const a = availability(s, m.id);
  const photo = s.photos[m.id];
  const ask: T2 = [`Hello, I want to ask about the ${low(m.name[0])}.`, `नमस्ते, ${m.name[1]} के बारे में पूछना है।`];
  const book = () => {
    act.basket([{ kind: m.id, option: o.id }]);
    go(`/book?plan=${plan}`);
  };
  return (
    <Screen
      foot={
        m.enquire ? (
          <div className="grid grid-cols-2 gap-2">
            <a className="btn btn-blue" href={callLink(SHOP.phones[0])}><Icon i="phone" size={20} />{L('Call for a quote', 'दाम पूछें')}</a>
            <a className="btn btn-tint" href={waLink(L(...ask), SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" size={20} />WhatsApp</a>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <p className="min-w-0 flex-1 leading-tight"><Money n={price} className="t-h1 block" /><span className="t-sm text-soft">{L(`for ${PLANS[plan].name[0]}`, `${PLANS[plan].name[1]} का`)}</span></p>
            <button type="button" className="btn min-w-40 btn-blue" onClick={book}>{L('Book', 'बुक करें')}<Icon i="go" size={20} /></button>
          </div>
        )
      }
    >
      <Field tone="blue" beats={[0.5]}>
        <Bar trail={<a className="icon-btn" aria-label={L('Ask on WhatsApp', 'व्हाट्सऐप पर पूछें')} href={waLink(L(...ask), SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" /></a>} />
        <Suspense fallback={<div className="relative -mt-4 h-76"><Still id={m.id} eager name="machine" className="absolute inset-0 m-auto size-full p-6" /></div>}>
          <Viewer machine={m} className="-mt-4 h-76" />
        </Suspense>
        <div className="px-5 pt-1">
          <h1 className="t-hero">{L(...m.name)}</h1>
          <p className="mt-1 text-[1.0625rem] leading-snug">{L(...m.line)}</p>
        </div>
      </Field>

      {!m.enquire && (
        <Section>
          <div className="mb-3"><Tag tone={a.tone} i={a.days ? 'clock' : 'done'}>{a.text(lang)}</Tag></div>
          {m.options.length > 1 && <div className="mb-4"><Choose label={L('Type', 'प्रकार')} value={o.id} onPick={setOption} items={m.options.map((x) => ({ v: x.id, name: L(...x.name), sub: `${rupee(monthPrice(s, m.id, x.id))} ${L('a month', 'महीना')}` }))} /></div>}
          <h2 className="t-h3 mb-2">{L('For how long', 'कितने दिन के लिए')}</h2>
          <Choose label={L('For how long', 'कितने दिन के लिए')} value={plan} onPick={setPlan} items={(Object.keys(PLANS) as PlanId[]).map((p) => ({ v: p, name: L(...PLANS[p].name), sub: rupee(planPrice(month, p)) }))} />
          <p className="mt-3 text-soft">{L(`${rupee(price / PLANS[plan].days)} a day. A deposit of ${rupee(o.deposit)} comes back when the machine does.`, `रोज़ के ${rupee(price / PLANS[plan].days)}। ${rupee(o.deposit)} जमा राशि मशीन लौटते ही वापस।`)}</p>
        </Section>
      )}

      <Section title={L('Comes with it', 'साथ में मिलेगा')}>
        <ul className="grid gap-y-2.5">{m.comes.map((c) => <li key={c[0]} className="flex items-start gap-2.5"><Icon i="check" size={21} weight={2.6} className="mt-0.5 text-green" />{L(...c)}</li>)}</ul>
      </Section>

      {photo && (
        <Section title={L('Our own machine', 'हमारी अपनी मशीन')}>
          <img src={photo} alt={L(`Photo of the shop’s ${low(m.name[0])}`, `दुकान की ${m.name[1]} की फ़ोटो`)} className="w-full rounded-tile" />
        </Section>
      )}

      <Section title={L('How to use it', 'कैसे चलाएँ')} trail={<Listen text={m.steps.map((x, i) => `${i + 1}. ${L(...x)}`).join(' ')} />}>
        <Steps steps={m.steps} />
      </Section>

      {m.rx && <Section><Notice i="papers" tone="amber">{L('Keep the doctor’s note ready. We ask for a photo of it when you book.', 'डॉक्टर की पर्ची तैयार रखें। बुकिंग के समय उसकी फ़ोटो लगेगी।')}</Notice></Section>}
    </Screen>
  );
}
