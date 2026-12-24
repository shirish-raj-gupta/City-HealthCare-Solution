import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { AREAS } from '../data/agra';
import type { Area } from '../data/agra';
import { KINDS, MACHINES, PLANS } from '../data/catalog';
import type { KindId, PlanId } from '../data/catalog';
import { TEAM } from '../data/seed';
import { act, bareName, itemName, monthPrice, useStore } from '../data/store';
import type { Rental, Unit } from '../data/types';
import { cheer } from '../lib/device';
import { ago, clock, day, days, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { backOn, extend, holder, planPrice, spent, stock, unitLabel, unitState } from '../logic/rules';
import { wayTo } from '../ui/Day';
import { Pulse } from '../ui/Pulse';
import { STATE } from '../ui/Units';
import { Icon } from '../ui/icons';
import { Bar, Choose, Days, Field, Go, Notice, Say, Screen, Section, Sheet, Still, Sure, Text, useGo } from '../ui/kit';
import { Facts, List, Reach, Row, Select } from '../ui/parts';
import { TabHead } from '../ui/shell';
import { Dates, Lane, Strip, wide } from './Timeline';
import type { Board } from './Timeline';
import { Collect, GiveJob } from './pick';

/* ---------- The calendar ---------- */

const B: Board = { from: -2, n: 25, w: 40, name: 60 };
type Show = 'late' | 'today' | 'week' | 'free' | 'service';
const SHOW: { v: Show; name: T2; dot?: string; none: T2 }[] = [
  { v: 'late', name: ['Late', 'लेट'], dot: 'bg-red', none: ['Nothing is late', 'कुछ भी लेट नहीं'] },
  { v: 'today', name: ['Back today', 'आज लौटेंगी'], dot: 'bg-yellow', none: ['Nothing comes back today', 'आज कुछ नहीं लौटेगा'] },
  { v: 'week', name: ['Back in 7 days', '7 दिन में लौटेंगी'], none: ['Nothing comes back this week', 'इस हफ़्ते कुछ नहीं लौटेगा'] },
  { v: 'free', name: ['Free now', 'अभी ख़ाली'], dot: 'bg-green', none: ['Nothing is free now', 'अभी कोई ख़ाली नहीं'] },
  { v: 'service', name: ['In service', 'सर्विस में'], dot: 'bg-[#8b98c4]', none: ['Nothing is in service', 'सर्विस में कुछ नहीं'] },
];

export function Rentals() {
  const L = useL();
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const [job, setJob] = useState<string>();
  const [adding, setAdding] = useState(false);
  const show = SHOW.find((x) => x.v === params.get('show'));
  const kind = KINDS.find((k) => k === params.get('kind'));
  const put = (k: 'show' | 'kind', v?: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });

  // Coming from Today with a filter on, its chip must be in sight.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => void chips.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }), [show]);

  const back7 = (u: Unit) => { const r = holder(s.rentals, u.id); return !!r && (r.status === 'here' || r.status === 'pickup') && r.end >= 0 && r.end <= 7; };
  const fits = (u: Unit, x?: Show) => (!x ? true : x === 'week' ? back7(u) : unitState(u, s.rentals) === x);
  const units = s.units.filter((u) => !kind || u.kind === kind);
  const kinds = KINDS.filter((k) => units.some((u) => u.kind === k && fits(u, show?.v)));
  const c = stock(s.units, s.rentals);
  const waiting = show ? [] : s.rentals.filter((r) => r.status === 'new' && (!kind || r.kind === kind));

  return (
    <Screen
      className="@container !overflow-x-auto !pb-0"
      head={
        <>
          <TabHead tone="navy" title={L('Rental calendar', 'किराए का कैलेंडर')} sub={L(`${c.out} of ${c.total} machines are out.`, `${c.total} में से ${c.out} मशीनें बाहर हैं।`)} />
          <div ref={chips} className="scroll-x flex-none gap-2 px-4 pb-2.5">
            <span className="relative flex-none">
              <select aria-label={L('Machine', 'मशीन')} className="chip field-sizing-content appearance-none pr-9" value={kind ?? ''} onChange={(e) => put('kind', e.target.value)}>
                <option value="">{L('All machines', 'सारी मशीनें')}</option>
                {KINDS.filter((k) => s.units.some((u) => u.kind === k)).map((k) => <option key={k} value={k}>{L(...MACHINES[k].name)}</option>)}
              </select>
              <Icon i="down" size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
            </span>
            {SHOW.map((x) => <button key={x.v} type="button" className="chip" aria-pressed={show?.v === x.v} onClick={() => put('show', show?.v === x.v ? undefined : x.v)}>{x.dot && <span className={`size-2.5 rounded-full ${x.dot}`} />}{L(...x.name)}<span className="font-bold tabular-nums">{units.filter((u) => fits(u, x.v)).length}</span></button>)}
          </div>
          <button type="button" className="btn btn-navy absolute right-4 bottom-4 z-30 rounded-full pr-5 pl-4 shadow-float" onClick={() => setAdding(true)}><Icon i="plus" size={22} />{L('Booking', 'बुकिंग')}</button>
        </>
      }
    >
      <div data-wide style={{ width: wide(B) }}>
        {waiting.length > 0 && (
          <div className="sticky left-0 w-[100cqw]">
            <Section title={L('Give these a machine', 'इन्हें मशीन देनी है')} className="pb-3">
              <List>{waiting.map((r) => <Row key={r.id} art={r.kind} to={`/owner/rentals/${r.id}`} title={L(`${bareName(r)[0]} for ${r.who[0]}`, `${r.who[1]} के लिए ${bareName(r)[1]}`)} sub={`${L(r.area, AREAS[r.area][1])}, ${L(onDay(r.start, 'en'), day(r.start, 'hi'))}`} trail={<button type="button" className="btn btn-sm btn-tint relative z-10 flex-none px-3.5" onClick={() => setJob(r.id)}>{L('Give', 'काम दें')}</button>} />)}</List>
            </Section>
          </div>
        )}
        {kinds.length > 0 && <Dates b={B} />}
        {kinds.map((k) => {
          const st = stock(s.units, s.rentals, k);
          const next = backOn(s.units, s.rentals, k);
          return (
            <section key={k} aria-label={L(...MACHINES[k].name)}>
              <div className="sticky left-0 flex w-[100cqw] items-center gap-2.5 px-3 pt-3.5 pb-1.5">
                <Still id={k} className="size-11 flex-none" />
                <h2 className="t-h3 min-w-0 flex-1">{L(...MACHINES[k].name)}</h2>
                <p className={`t-sm flex-none ${st.free ? 'text-soft' : 'font-semibold text-amber'}`}>{st.free ? L(`${st.free} of ${st.total} free`, `${st.total} में से ${st.free} ख़ाली`) : next === undefined ? L('None free', 'कोई ख़ाली नहीं') : L(`Next free ${onDay(next, 'en')}`, `अगली ${day(next, 'hi')} को`)}</p>
              </div>
              <ul>{units.filter((u) => u.kind === k && fits(u, show?.v)).map((u) => <UnitLane key={u.id} u={u} r={holder(s.rentals, u.id)} />)}</ul>
            </section>
          );
        })}
        {!kinds.length && show && <div className="sticky left-0 w-[100cqw]"><Say id="calendar" title={L(...show.none)} action={<button type="button" className="btn btn-tint w-full" onClick={() => setParams({}, { replace: true })}>{L('Show all machines', 'सारी मशीनें दिखाएँ')}</button>} /></div>}
        <div className="h-22" />
      </div>
      <GiveJob r={s.rentals.find((r) => r.id === job && r.status === 'new')} onClose={() => setJob(undefined)} />
      <NewBooking open={adding} onClose={() => setAdding(false)} kind={kind} />
    </Screen>
  );
}

function UnitLane({ u, r }: { u: Unit; r?: Rental }) {
  const L = useL();
  const name = unitLabel(u.id);
  const going = r && (r.status === 'ready' || r.status === 'onway');
  const st = unitState(u, r ? [r] : []);
  const look = going ? 'bg-white text-blue-deep shadow-[inset_0_0_0_2px_var(--color-blue)]' : STATE[st].look;
  return (
    <Lane b={B} name={<Go to={`/owner/unit/${u.id}`} aria-label={L(...name)} className="ml-3 grid size-10 place-items-center rounded-xl bg-white text-[1.0625rem] font-bold">{u.no}</Go>}>
      {r ? (
        <Strip b={B} to={`/owner/rentals/${r.id}`} start={r.start} end={Math.max(r.end, 0)} look={look} i={going ? 'truck' : STATE[st].mark} live={r.status === 'onway'} text={L(...r.who)} label={L(`${name[0]}: ${r.who[0]}, ${going ? 'goes out' : STATE[st].name[0].toLowerCase()}, until ${day(r.end, 'en')}`, `${name[1]}: ${r.who[1]}, ${going ? 'जा रही है' : STATE[st].name[1]}, ${day(r.end, 'hi')} तक`)} />
      ) : (
        <Go to={`/owner/unit/${u.id}`} className={`t-sm absolute inset-y-0 flex items-center gap-1.5 font-semibold whitespace-nowrap ${u.service ? 'text-soft' : 'text-green'}`} style={{ left: -B.from * B.w + 10 }}><Icon i={u.service ? 'wrench' : 'check'} size={17} weight={2.6} />{u.service ? L(...u.service) : L('Free', 'ख़ाली')}</Go>
      )}
    </Lane>
  );
}

/* ---------- A booking that came by phone or at the counter ---------- */

function NewBooking({ open, onClose, kind }: { open: boolean; onClose: () => void; kind?: KindId }) {
  const L = useL();
  const s = useStore();
  const { go } = useGo();
  const [who, setWho] = useState('');
  const [area, setArea] = useState<Area>('Namner');
  const [pick, setPick] = useState<KindId>();
  const k = pick ?? kind ?? 'wheelchair';
  const m = MACHINES[k];
  const [opt, setOpt] = useState('');
  const option = m.options.find((o) => o.id === opt) ?? m.options[0]!;
  const [plan, setPlan] = useState<PlanId>('m1');
  const [start, setStart] = useState(0);
  const [bad, setBad] = useState(false);
  const month = monthPrice(s, k, option.id);
  const save = () => {
    if (!who.trim()) return setBad(true);
    const id = act.phoneBooking({ who: who.trim(), area, kind: k, option: option.id, plan, start });
    cheer();
    onClose();
    setWho('');
    setBad(false);
    go(`/owner/rentals/${id}`);
  };
  return (
    <Sheet open={open} onClose={onClose} title={L('Booking by phone', 'फ़ोन से आई बुकिंग')} foot={<button type="button" className="btn btn-navy w-full" onClick={save}>{L(`Save, ${rupee(planPrice(month, plan))}`, `सेव करें, ${rupee(planPrice(month, plan))}`)}</button>}>
      <div className="space-y-4">
        <Text label={L('Family’s name', 'परिवार का नाम')} value={who} autoComplete="off" onChange={(e) => { setWho(e.target.value); setBad(false); }} error={bad ? L('Write a name, so the crew knows whom to ask for.', 'नाम लिखें, ताकि टीम को पता हो किससे मिलना है।') : undefined} />
        <Select<Area> label={L('Area in Agra', 'आगरा में इलाका')} value={area} onPick={setArea} items={(Object.keys(AREAS) as Area[]).map((v) => ({ v, name: L(AREAS[v][0], AREAS[v][1]) }))} />
        <Select<KindId> label={L('Machine', 'मशीन')} value={k} onPick={setPick} items={KINDS.filter((x) => !MACHINES[x].enquire).map((v) => ({ v, name: L(...MACHINES[v].name) }))} />
        {m.options.length > 1 && <Choose label={L('Which one', 'कौन सी')} value={option.id} onPick={setOpt} items={m.options.map((o) => ({ v: o.id, name: L(...o.short), sub: rupee(monthPrice(s, k, o.id)) }))} />}
        <div><p className="mb-1.5 font-semibold">{L('For how long', 'कितने दिन')}</p><Choose label={L('For how long', 'कितने दिन')} value={plan} onPick={setPlan} items={(Object.keys(PLANS) as PlanId[]).map((p) => ({ v: p, name: L(...PLANS[p].name), sub: rupee(planPrice(month, p)) }))} /></div>
        <div className="[&_.scroll-x]:-mx-5 [&_.scroll-x]:px-5"><p className="mb-1.5 font-semibold">{L('From', 'कब से')}</p><Days value={start} n={10} onPick={setStart} /></div>
      </div>
    </Sheet>
  );
}

/* ---------- One rental ---------- */

function headOf(r: Rental): T2 {
  switch (r.status) {
    case 'new': return ['Needs a machine', 'मशीन देनी है'];
    case 'ready': return [`Goes out ${onDay(r.start, 'en')}`, `${day(r.start, 'hi')} जाएगी`];
    case 'onway': return ['On the way', 'रास्ते में'];
    case 'done': return ['Back in the shop', 'दुकान में वापस'];
    default: return r.end < 0 ? [`${days(-r.end)[0]} late`, `${days(-r.end)[1]} लेट`] : r.status === 'pickup' ? ['Coming back', 'वापस आ रही है'] : r.end === 0 ? ['Comes back today', 'आज लौटेगी'] : [`${days(r.end)[0]} left`, `${days(r.end)[1]} बचे`];
  }
}

export function RentalPage() {
  const { id } = useParams();
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const s = useStore();
  const [open, setOpen] = useState<'give' | 'extend' | 'collect'>();
  const [plan, setPlan] = useState<PlanId>('m1');
  const r = s.rentals.find((x) => x.id === id);
  if (!r) return <Screen><Field tone="navy"><Bar title={L('Rental', 'किराया')} /></Field><Say id="papers" title={L('This booking is gone', 'यह बुकिंग अब नहीं है')} action={<Go to="/owner/rentals" how="tab" className="btn btn-navy w-full">{L('Open the calendar', 'कैलेंडर खोलें')}</Go>}>{L('It was cancelled, or the demo was started again.', 'रद्द हो गई, या डेमो फिर से शुरू हुआ।')}</Say></Screen>;

  const name = r.unit ? unitLabel(r.unit) : bareName(r);
  const due = s.dues.find((d) => d.rental === r.id && d.paid === undefined);
  const out = r.status === 'here' || r.status === 'pickup';
  const month = monthPrice(s, r.kind, r.option);
  const longer = extend(r, plan, month);
  const by = r.staff && TEAM[r.staff].name;
  const moving = r.status === 'ready' || r.status === 'onway' || r.status === 'pickup';
  const text = out
    ? L(`Hello, ${name[0]} ${r.end < 0 ? 'was due back' : 'is with you until'} ${day(r.end, 'en', false)}. Return or extend?`, `नमस्ते, ${name[1]} ${day(r.end, 'hi', false)} ${r.end < 0 ? 'को लौटानी थी' : 'तक आपके पास है'}। वापस या बढ़ाएँ?`)
    : L(`Hello, your ${bareName(r)[0]} comes ${onDay(r.start, 'en')}.`, `नमस्ते, आपकी ${bareName(r)[1]} ${day(r.start, 'hi')} आएगी।`);

  return (
    <Screen
      foot={
        r.status === 'here' ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-tint" onClick={() => setOpen('collect')}><Icon i="undo" size={20} />{L('Collect it', 'वापस मँगाएँ')}</button>
            <button type="button" className="btn btn-navy" onClick={() => setOpen('extend')}><Icon i="calendar" size={20} />{L('Extend', 'बढ़ाएँ')}</button>
          </div>
        ) : r.status === 'new' ? <button type="button" className="btn btn-navy w-full" onClick={() => setOpen('give')}>{L('Choose machine and person', 'मशीन और व्यक्ति चुनें')}<Icon i="go" size={20} /></button> : undefined
      }
    >
      <Field tone={r.end < 0 && out ? 'red' : 'navy'} beats={[0.86]}>
        <Bar title={L(...r.who)} sub={`${r.address ? `${r.address}, ` : ''}${L(r.area, AREAS[r.area][1])}`} trail={<a className="icon-btn" aria-label={L('Open the way in Maps', 'मैप में रास्ता खोलें')} href={wayTo(r)} target="_blank" rel="noreferrer"><Icon i="nav" size={22} /></a>} />
        <div className="flex items-center pl-5">
          <div className="min-w-0 flex-1"><p className="t-hero">{L(...headOf(r))}</p><p className="mt-1.5 leading-snug">{L(...name)}{r.unit && <span className="block opacity-90">{L(...itemName(r))}</span>}</p></div>
          <Still id={r.kind} eager className="-my-1 size-36 flex-none" />
        </div>
        {out && <div className="px-5 pb-1"><Pulse p={spent(r)} tone="#fff" rest="rgb(255 255 255 / 0.4)" h={30} /><div className="t-sm mt-1 flex justify-between"><span>{day(r.start, lang, false)}</span><span>{day(r.end, lang, false)}</span></div></div>}
      </Field>

      {due && (
        <Section>
          <Notice i="rupee" tone={due.day < 0 ? 'red' : 'amber'} action={<div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-sm btn-white" onClick={() => { act.paid(due.id, 'upi'); cheer(); }}>{L('Got it by UPI', 'यूपीआई से मिला')}</button><button type="button" className="btn btn-sm btn-white" onClick={() => { act.paid(due.id, 'cash'); cheer(); }}>{L('Got it in cash', 'नकद मिला')}</button></div>}>
            {due.day < 0 ? L(`${rupee(due.amount)} rent is due since ${day(due.day, 'en', false)}.`, `${rupee(due.amount)} किराया ${day(due.day, 'hi', false)} से बाकी है।`) : L(`${rupee(due.amount)} rent is due ${onDay(due.day, 'en')}.`, `${rupee(due.amount)} किराया ${day(due.day, 'hi')} देना है।`)}
          </Notice>
        </Section>
      )}

      <Section title={L('Reach the family', 'परिवार से बात')}>
        <Reach who={r.who} text={text} />
        {out && <button type="button" disabled={!!r.reminded} className="btn btn-white mt-2 w-full" onClick={() => act.remind(r.id)}><Icon i={r.reminded ? 'check' : 'bell'} size={20} live={r.reminded} />{r.reminded ? L(`Reminder sent, ${ago(r.reminded, 'en')}`, `याद दिलाया, ${ago(r.reminded, 'hi')}`) : L('Send a reminder from the app', 'ऐप से याद दिलाएँ')}</button>}
      </Section>

      {moving && by && r.staff && (
        <Section title={r.status === 'pickup' ? L('Who collects it', 'कौन लाएगा') : L('Who takes it', 'कौन ले जाएगा')}>
          <List><Row face={r.staff} to={r.status === 'onway' ? '/owner/dispatch' : undefined} title={L(...by)} sub={r.status === 'onway' ? L('Driving there now', 'अभी रास्ते में') : r.at ? `${day(r.status === 'pickup' ? Math.max(0, r.end) : r.start, lang)}, ${clock(r.at, lang)}` : undefined} trail={r.status === 'onway' ? undefined : <button type="button" className="btn btn-sm btn-tint relative z-10" onClick={() => setOpen(r.status === 'pickup' ? 'collect' : 'give')}>{L('Change', 'बदलें')}</button>} /></List>
        </Section>
      )}

      <Section title={L('Money and papers', 'पैसे और काग़ज़')}>
        <Facts
          rows={[
            [L('Rent', 'किराया'), <>{rupee(r.rent)} <span className="font-normal text-soft">{L(PLANS[r.plan].name[0], PLANS[r.plan].name[1])}</span></>],
            [L('Rent paid', 'किराया मिला'), r.paid ? (r.method === 'cash' ? L('Yes, cash', 'हाँ, नकद') : L('Yes, UPI', 'हाँ, यूपीआई')) : L('Not yet', 'अभी नहीं')],
            [r.status === 'done' ? L('Deposit sent back', 'जमा राशि लौटाई') : L('Deposit you hold', 'आपके पास जमा राशि'), rupee(r.deposit)],
            r.extended ? [L('Extended', 'बढ़ाया'), L(r.extended === 1 ? 'Once' : `${r.extended} times`, `${r.extended} बार`)] : false,
          ]}
        />
        {(r.proof.photo || r.proof.sign) && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            {r.proof.photo && <figure className="rounded-tile bg-white p-2.5"><img src={r.proof.photo} alt={L('Photo taken at the door', 'दरवाज़े पर ली गई फ़ोटो')} className="h-24 w-full rounded-xl object-cover" /><figcaption className="t-sm mt-1.5 text-center text-soft">{L('At the door', 'दरवाज़े पर')}</figcaption></figure>}
            {r.proof.sign && <figure className="rounded-tile bg-white p-2.5"><img src={r.proof.sign} alt={L('Signature', 'साइन')} className="h-24 w-full object-contain" /><figcaption className="t-sm mt-1.5 text-center text-soft">{L('Signed', 'साइन')}</figcaption></figure>}
          </div>
        )}
      </Section>

      {r.unit && <Section title={L('The machine', 'मशीन')}><List><Row art={r.kind} to={`/owner/unit/${r.unit}`} title={L(...unitLabel(r.unit))} sub={L('Its history, cleaning and service', 'इसका इतिहास, सफ़ाई और सर्विस')} /></List></Section>}
      {r.status === 'new' && <Section><Sure again={L('Tap again to cancel it', 'रद्द करने के लिए फिर छुएँ')} onDone={() => { act.cancel(r.id); go('/owner/rentals', 'tab', true); }}>{L('Cancel this booking', 'बुकिंग रद्द करें')}</Sure></Section>}

      <GiveJob r={open === 'give' ? r : undefined} onClose={() => setOpen(undefined)} />
      <Collect r={open === 'collect' ? r : undefined} onClose={() => setOpen(undefined)} />
      <Sheet open={open === 'extend'} onClose={() => setOpen(undefined)} title={L('Extend this rental', 'किराया बढ़ाएँ')} foot={<button type="button" className="btn btn-navy w-full" onClick={() => { act.extend(r.id, plan); cheer(); setOpen(undefined); }}>{L(`Extend by ${PLANS[plan].name[0]}`, `${PLANS[plan].name[1]} बढ़ाएँ`)}</button>}>
        <Choose label={L('For how long', 'कितने दिन के लिए')} value={plan} onPick={setPlan} items={(Object.keys(PLANS) as PlanId[]).map((p) => ({ v: p, name: L(...PLANS[p].name), sub: rupee(planPrice(month, p)) }))} />
        <p className="mt-4 text-[1.0625rem] leading-snug">{L(`It stays until ${day(longer.end, 'en', false)}. ${rupee(longer.price)} is added to what they owe you.`, `${day(longer.end, 'hi', false)} तक उनके पास रहेगी। ${rupee(longer.price)} उनके बाकी में जुड़ेंगे।`)}</p>
      </Sheet>
    </Screen>
  );
}
