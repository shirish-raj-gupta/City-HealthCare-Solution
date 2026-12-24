import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { MACHINES, PLANS, SERVICES, optionOf } from '../data/catalog';
import type { PlanId } from '../data/catalog';
import { NEHA } from '../data/seed';
import { act, bareName, itemName, monthPrice, useStore } from '../data/store';
import type { Choice } from '../data/store';
import type { Rental } from '../data/types';
import { cheer } from '../lib/device';
import { day, low, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { carePrice, planPrice } from '../logic/rules';
import { Crescents } from '../ui/Logo';
import { Room, roomOf } from '../ui/Room';
import { Icon } from '../ui/icons';
import { Bar, Choose, Days, Field, Money, Notice, Photo, Screen, Section, Sheet, Sign, Still, useGo } from '../ui/kit';
import { Bill, SLOTS, Slots, Where, firstDay, slotAt, slotsOn } from '../ui/parts';
import type { Slot } from '../ui/parts';
import { availability } from './Rent';

const NAMES: T2[] = [['When and where', 'कब और कहाँ'], ['Papers', 'काग़ज़'], ['Pay', 'भुगतान']];
const AT = [0.17, 0.5, 0.83];

const TERMS: T2[] = [
  ['The machine belongs to the shop. You keep it safe while it is with you.', 'मशीन दुकान की है। आपके पास रहते हुए आप उसका ध्यान रखेंगे।'],
  ['If it stops working, call us at any hour. Do not open or repair it yourself.', 'ख़राब हो तो किसी भी समय फ़ोन करें। ख़ुद खोलें या ठीक न करें।'],
  ['Damage from a fall, water or opening it is paid from the deposit.', 'गिरने, पानी या खोलने से हुआ नुक़सान जमा राशि से कटेगा।'],
  ['Tell us by the last day if you want to return it or keep it longer.', 'आख़िरी दिन तक बता दें कि लौटाना है या और रखना है।'],
];

/** Three short steps, then the machine lands in the room. */
export function Book() {
  const L = useL();
  const lang = useLang();
  const nav = useNavigate();
  const { go, back } = useGo();
  const [params] = useSearchParams();
  const s = useStore();
  const step = Math.min(2, Number(params.get('step') ?? 0));
  const nurse = params.has('nurse');
  const [items, setItems] = useState<Choice[]>(s.basket);
  const [plan, setPlan] = useState<PlanId>((params.get('plan') as PlanId) || 'm1');
  const least = Math.max(firstDay(), ...items.map((i) => availability(s, i.kind).days));
  const [start, setStart] = useState(least);
  const [slot, setSlot] = useState<Slot>(() => slotsOn(least)[0] ?? SLOTS[0]!);
  const [id, setId] = useState<string>();
  const [note, setNote] = useState<string>();
  const [sign, setSign] = useState<string>();
  const [method, setMethod] = useState<'upi' | 'cash'>('upi');
  const [bad, setBad] = useState(false);
  const [upi, setUpi] = useState<'open' | 'busy'>();
  const [made, setMade] = useState<Rental[]>();

  useEffect(() => {
    if (!items.length && !made) void nav('/rent', { replace: true });
  }, [items.length, made, nav]);
  useEffect(() => setBad(false), [step]);

  if (made) return <Booked made={made} nurse={nurse} />;

  const rx = items.some((i) => MACHINES[i.kind].rx);
  const days = PLANS[plan].days;
  const rent = (i: Choice) => planPrice(monthPrice(s, i.kind, i.option), plan);
  const deposit = items.reduce((t, i) => t + optionOf(i.kind, i.option).deposit, 0);
  const care = nurse ? carePrice('nurse', '12d', days) : 0;
  const total = items.reduce((t, i) => t + rent(i), 0) + deposit + care;
  const ok = [!!s.address.line.trim(), !!id && (!rx || !!note) && !!sign, true][step]!;

  const to = (n: number) => {
    params.set('step', String(n));
    go(`/book?${params.toString()}`);
  };
  const confirm = () => {
    const out = act.book({ items, plan, start, at: slotAt(start, slot), method, sign });
    if (nurse) act.bookCare({ service: 'nurse', shift: '12d', start, days, helps: [0] });
    setUpi(undefined);
    setMade(out);
    cheer();
    document.documentElement.dataset.go = 'tab';
  };
  const next = () => {
    if (!ok) return setBad(true);
    if (step < 2) return to(step + 1);
    if (method === 'cash') return confirm();
    setUpi('open');
  };
  const pay = () => {
    setUpi('busy');
    setTimeout(confirm, 1500);
  };

  return (
    <Screen
      key={step}
      foot={
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 leading-tight"><Money n={total} className="t-h1 block" /><span className="t-sm text-soft">{L('with deposit', 'जमा राशि के साथ')}</span></p>
          <button type="button" className="btn min-w-40 btn-blue" onClick={next}>{step < 2 ? L('Continue', 'आगे बढ़ें') : method === 'upi' ? L('Pay by UPI', 'यूपीआई से दें') : L('Confirm', 'पक्का करें')}<Icon i="go" size={20} /></button>
        </div>
      }
    >
      <Field tone="blue" beats={AT.slice(0, step + 1)} dots={AT.slice(step + 1)}>
        <Bar onBack={back} title={L(...NAMES[step]!)} sub={L(`Step ${step + 1} of 3`, `3 में से ${step + 1}`)} />
        <div className="h-2" />
      </Field>

      {step === 0 && (
        <>
          <Section>
            <ul className="overflow-hidden rounded-tile bg-white">
              {items.map((i) => (
                <li key={i.kind} className="flex items-center gap-3 py-2 pr-1.5 pl-3 not-first:border-t not-first:border-line">
                  <Still id={i.kind} className="size-14 flex-none" />
                  <div className="min-w-0 flex-1"><p className="t-h3">{L(...itemName(i))}</p><p className="t-sm text-soft"><Money n={rent(i)} /> {L(`for ${PLANS[plan].name[0]}`, `${PLANS[plan].name[1]} के`)}</p></div>
                  {items.length > 1 && <button type="button" className="icon-btn text-soft" aria-label={L(`Remove ${MACHINES[i.kind].name[0]}`, `${MACHINES[i.kind].name[1]} हटाएँ`)} onClick={() => setItems(items.filter((x) => x !== i))}><Icon i="close" size={21} /></button>}
                </li>
              ))}
              {nurse && <li className="flex items-center gap-3 border-t border-line py-2 pr-3 pl-3"><Still id="nurse" className="size-14 flex-none" /><div className="min-w-0 flex-1"><p className="t-h3">{L('Nurse, 12 hours a day', 'नर्स, रोज़ 12 घंटे')}</p><p className="t-sm text-soft"><Money n={care} /> {L(`for ${PLANS[plan].name[0]}`, `${PLANS[plan].name[1]} के`)}</p></div></li>}
            </ul>
          </Section>
          <Section title={L('For how long', 'कितने दिन के लिए')}><Choose label={L('For how long', 'कितने दिन के लिए')} value={plan} onPick={setPlan} items={(Object.keys(PLANS) as PlanId[]).map((p) => ({ v: p, name: L(...PLANS[p].name) }))} /></Section>
          <Section title={L('Bring it on', 'किस दिन लाएँ')}>
            <Days value={start} from={least} n={12} onPick={(d) => { setStart(d); if (!slotsOn(d).includes(slot)) setSlot(slotsOn(d)[0]!); }} />
            <div className="mt-3"><Slots day={start} value={slot} onPick={setSlot} /></div>
          </Section>
          <Section title={L('To this address', 'इस पते पर')}><Where floors={items.some((i) => i.kind === 'bed' || i.kind === 'ventilator')} bad={bad} /></Section>
        </>
      )}

      {step === 1 && (
        <>
          <Section title={L('Photo ID', 'पहचान पत्र')}>
            <Photo value={id} onPhoto={setId} i="card" label={L('Take a photo of your ID', 'पहचान पत्र की फ़ोटो लें')} hint={L('Aadhaar, voter card or licence', 'आधार, वोटर कार्ड या लाइसेंस')} sample="SAMPLE ID" />
            {bad && !id && <Miss>{L('Add a photo of your ID.', 'पहचान पत्र की फ़ोटो जोड़ें।')}</Miss>}
          </Section>
          {rx && (
            <Section title={L('Doctor’s note', 'डॉक्टर की पर्ची')}>
              <Photo value={note} onPhoto={setNote} i="papers" label={L('Take a photo of the note', 'पर्ची की फ़ोटो लें')} hint={L('We set the machine from it', 'मशीन इसी से सेट होगी')} sample="SAMPLE NOTE" />
              {bad && !note && <Miss>{L('Add a photo of the doctor’s note.', 'डॉक्टर की पर्ची की फ़ोटो जोड़ें।')}</Miss>}
            </Section>
          )}
          <Section title={L('Agreement', 'समझौता')}>
            <ul className="rounded-tile bg-white px-4 py-1.5">{TERMS.map((t) => <li key={t[0]} className="py-2.5 leading-snug not-first:border-t not-first:border-line">{L(...t)}</li>)}</ul>
          </Section>
          <Section title={L('Your signature', 'आपके साइन')}>
            <Sign value={sign} onSign={setSign} name={L(...NEHA)} />
            {bad && !sign && <Miss>{L('Sign in the box to agree.', 'सहमति के लिए बॉक्स में साइन करें।')}</Miss>}
          </Section>
        </>
      )}

      {step === 2 && (
        <>
          <Section>
            <Bill
              lines={[
                ...items.map((i): [string, number] => [L(...itemName(i)), rent(i)]),
                nurse && [L('Nurse, 12 hours a day', 'नर्स, रोज़ 12 घंटे'), care, L(`${days} days`, `${days} दिन`)],
                [L('Deposit', 'जमा राशि'), deposit, L('Comes back when the machine does', 'मशीन लौटते ही वापस')],
                [L('Delivery and fitting', 'डिलीवरी और फ़िटिंग'), 0],
              ]}
              total={L('To pay', 'कुल')}
            />
            <p className="mt-3 flex items-start gap-2.5 text-soft"><Icon i="calendar" size={21} className="mt-0.5 text-blue" />{L(`${day(start, lang)}, ${slot.name[0]}, ${s.address.area}`, `${day(start, lang)}, ${slot.name[1]}`)}</p>
          </Section>
          <Section title={L('How will you pay?', 'पैसे कैसे देंगे?')}>
            <Choose label={L('How will you pay?', 'पैसे कैसे देंगे?')} value={method} onPick={setMethod} items={[{ v: 'upi', name: L('UPI now', 'अभी यूपीआई से'), sub: L('Any app', 'कोई भी ऐप') }, { v: 'cash', name: L('At the door', 'दरवाज़े पर'), sub: L('Cash or UPI', 'नकद या यूपीआई') }]} />
          </Section>
        </>
      )}

      <Sheet open={!!upi} onClose={() => upi !== 'busy' && setUpi(undefined)} title={upi === 'busy' ? L('Paying', 'भुगतान हो रहा है') : L('Pay by UPI', 'यूपीआई से दें')} foot={upi === 'open' && <button type="button" className="btn w-full btn-green" onClick={pay}>{L(`Pay ${rupee(total)}`, `${rupee(total)} दें`)}</button>}>
        {upi === 'busy' ? (
          <div className="grid place-items-center py-8"><Crescents size={88} busy /><p className="mt-4 text-soft" role="status">{L('Do not close the app', 'ऐप बंद न करें')}</p></div>
        ) : (
          <>
            <div className="flex items-center gap-4"><Still id="pay" className="size-24" /><p className="min-w-0 flex-1 leading-snug"><Money n={total} className="t-hero block" /><span className="text-soft">{L('to City Health Care Solution', 'सिटी हेल्थ केयर सॉल्यूशन को')}</span></p></div>
            <div className="mt-4"><Notice i="info">{L('Demo: no money leaves your account.', 'डेमो: आपके खाते से पैसे नहीं कटेंगे।')}</Notice></div>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const Miss = ({ children }: { children: string }) => <p role="alert" className="t-sm mt-1.5 font-semibold text-red-deep">{children}</p>;

/** The room again, and what was just booked landing in it. */
function Booked({ made, nurse }: { made: Rental[]; nurse: boolean }) {
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const rentals = useStore((s) => s.rentals);
  const [n, setN] = useState(0);
  const added = roomOf([...made.map((r) => r.kind), ...(nurse ? (['nurse'] as const) : [])]);
  const before = roomOf(rentals.filter((r) => r.mine && (r.status === 'here' || r.status === 'pickup')).map((r) => r.kind));
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(added.length, x + 1)), 650);
    return () => clearInterval(t);
  }, [added.length]);
  const first = made[0]!;
  const what: T2 = made.length > 1 ? [`${made.length} machines`, `${made.length} मशीनें`] : bareName(first);
  const all = [...new Set([...before, ...added.slice(0, n)])];
  return (
    <Screen
      className="bg-white"
      foot={
        <div className="grid gap-2">
          <button type="button" className="btn btn-blue" onClick={() => go('/home', 'tab', true)}>{L('Back to the room', 'कमरे पर वापस')}</button>
          <button type="button" className="btn btn-line" onClick={() => { act.mode('owner'); go(`/owner/rentals/${first.id}`, 'tab', true); }}><Icon i="shop" size={20} />{L('See it as the shop', 'दुकान की नज़र से देखें')}</button>
        </div>
      }
    >
      <Field tone="blue" beats={AT}>
        <Room items={all.map((id) => ({ id }))} label={L('Your room with the new booking', 'नई बुकिंग के साथ आपका कमरा')} className="mt-18 -ml-[3%] w-[106%]" />
      </Field>
      <div className="up px-5" role="status">
        <h1 className="t-hero">{L('Booked', 'बुकिंग हो गई')}</h1>
        <p className="mt-1.5 text-[1.0625rem]">{L(`${what[0]} for ${onDay(first.start, lang)}. The shop now chooses who brings it, and you get a message.`, `${what[1]}, ${day(first.start, lang)}। दुकान तय करेगी कौन लाएगा, आपको संदेश मिलेगा।`)}</p>
        <p className="mt-3 flex items-start gap-2.5 text-soft"><Icon i="papers" size={21} className="mt-0.5 text-blue" />{first.paid ? L('Paid. The receipt and agreement are in Rentals.', 'पैसे मिल गए। रसीद और समझौता “किराए” में है।') : L('Pay at the door. The agreement is in Rentals.', 'पैसे दरवाज़े पर दें। समझौता “किराए” में है।')}</p>
        {nurse && <p className="mt-2 flex items-start gap-2.5 text-soft"><Icon i="heart" size={21} className="mt-0.5 text-plum" />{L(`The ${low(SERVICES.nurse.name[0])} comes from the same day.`, `${SERVICES.nurse.name[1]} का आना उसी दिन से।`)}</p>}
      </div>
    </Screen>
  );
}
