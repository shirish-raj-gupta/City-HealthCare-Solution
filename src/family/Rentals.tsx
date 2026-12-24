import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { MACHINES, PLANS } from '../data/catalog';
import type { PlanId } from '../data/catalog';
import { NEHA, TEAM } from '../data/seed';
import { act, itemName, mine, monthPrice, rideAt, useStore } from '../data/store';
import type { Rental } from '../data/types';
import { cheer, waLink } from '../lib/device';
import { clock, day, days, low, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { extend, planPrice, spent, unitLabel } from '../logic/rules';
import { Pulse } from '../ui/Pulse';
import { Icon } from '../ui/icons';
import { Bar, Choose, Days, Field, Go, Notice, Say, Screen, Section, Sheet, Still, Sure, useGo } from '../ui/kit';
import { Bill, Contact, Facts, List, Listen, Row, SLOTS, Slots, Steps, firstDay, slotAt, slotsOn } from '../ui/parts';
import type { Slot } from '../ui/parts';
import { TabHead } from '../ui/shell';

/** One line on where a rental stands. */
export function status(r: Rental): T2 {
  const by = TEAM[r.staff ?? 'rakesh'].name;
  const when: T2 = [`${day(r.start, 'en')}${r.at ? `, ${clock(r.at)}` : ''}`, `${day(r.start, 'hi')}${r.at ? `, ${clock(r.at, 'hi')}` : ''}`];
  switch (r.status) {
    case 'new': return [`Asked for ${when[0].replace(/^T/, 't')}`, `${when[1]} के लिए`];
    case 'ready': return [`${by[0]} brings it ${when[0].replace(/^T/, 't')}`, `${by[1]} ${when[1]} लाएँगे`];
    case 'onway': return rideAt(r.ride ?? { p0: 0, secs: 1 }) >= 1 ? [`${by[0]} is at your door`, `${by[1]} दरवाज़े पर हैं`] : [`${by[0]} is on the way`, `${by[1]} रास्ते में हैं`];
    case 'pickup': return [`${by[0]} collects it${r.at ? ` at ${clock(r.at)}` : ''}`, `${by[1]}${r.at ? ` ${clock(r.at, 'hi')} बजे` : ''} लेने आएँगे`];
    case 'done': return ['Returned', 'लौटा दी'];
    default: return [`Until ${day(r.end, 'en', false)}`, `${day(r.end, 'hi', false)} तक`];
  }
}

export function Rentals() {
  const L = useL();
  const s = useStore();
  const all = mine(s);
  const live = all.filter((r) => r.status !== 'done').sort((a, b) => a.end - b.end);
  const past = all.filter((r) => r.status === 'done');
  const next = live.find((r) => r.status === 'here');
  const held = live.reduce((t, r) => t + r.deposit, 0);
  const paid = s.dues.filter((d) => d.mine && d.paid !== undefined);
  return (
    <Screen>
      <TabHead tone="blue" title={L('Rentals', 'किराए')} sub={next ? L(`${MACHINES[next.kind].name[0]} ends first, ${onDay(next.end, 'en')}.`, `सबसे पहले ${MACHINES[next.kind].name[1]}, ${day(next.end, 'hi')} तक।`) : L('Nothing in your home right now.', 'अभी घर में कोई मशीन नहीं है।')} />
      {live.length === 0 && <Say id="bed" title={L('No rentals yet', 'अभी कोई किराया नहीं')} action={<Go to="/rent" className="btn btn-blue w-full">{L('See equipment', 'मशीनें देखें')}</Go>}>{L('What you book shows here, with its last day and receipt.', 'जो बुक करेंगे वह यहाँ दिखेगा, आख़िरी दिन और रसीद के साथ।')}</Say>}
      {live.length > 0 && (
        <Section>
          <List>
            {live.map((r) => (
              <li key={r.id} className="relative p-3.5 not-first:border-t not-first:border-line has-[.stretch-link:active]:bg-blue-tint/60">
                <div className="flex items-center gap-3">
                  <Still id={r.kind} className="size-18 flex-none" />
                  <div className="min-w-0 flex-1"><Go to={r.status === 'onway' ? `/track/${r.id}` : `/rentals/${r.id}`} className="t-h3 stretch-link block">{L(...itemName(r))}</Go><p className="t-sm text-soft">{L(...status(r))}</p></div>
                  {r.status === 'here' && <p className="flex-none text-right leading-none"><span className="text-[1.75rem] font-extrabold [font-stretch:86%]">{Math.max(0, r.end)}</span><span className="t-xs mt-0.5 block">{L(r.end === 1 ? 'day left' : 'days left', 'दिन बचे')}</span></p>}
                  {r.status === 'onway' && <Icon i="truck" live className="text-blue" />}
                </div>
                <Pulse p={r.status === 'onway' ? rideAt(r.ride ?? { p0: 0, secs: 1 }) : r.status === 'here' || r.status === 'pickup' ? spent(r) : 0} tone={r.status === 'here' && r.end <= 4 ? 'var(--color-red)' : undefined} h={24} className="mt-1" />
              </li>
            ))}
          </List>
        </Section>
      )}
      {held > 0 && <Section><Notice i="shield" tone="green">{L(`The shop holds ${rupee(held)} of yours as deposit. It comes back when the machines do.`, `दुकान के पास आपके ${rupee(held)} जमा हैं। मशीनें लौटते ही वापस मिलेंगे।`)}</Notice></Section>}
      {past.length > 0 && <Section title={L('Returned', 'लौटाई हुई')}><List>{past.map((r) => <Row key={r.id} art={r.kind} to={`/rentals/${r.id}`} title={L(...itemName(r))} sub={L('Deposit sent back', 'जमा राशि वापस भेजी')} />)}</List></Section>}
      {paid.length > 0 && <Section title={L('Payments', 'भुगतान')}><Facts rows={paid.map((d) => [L(...d.what), rupee(d.amount)])} /></Section>}
    </Screen>
  );
}

/* ---------- One rental ---------- */

const TROUBLE: T2[] = [['Not switching on', 'चालू नहीं हो रही'], ['Strange noise', 'अजीब आवाज़'], ['Alarm keeps ringing', 'अलार्म बज रहा है'], ['A part is missing or broken', 'कोई हिस्सा टूटा या ग़ायब है']];

export function RentalPage() {
  const { id } = useParams();
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const [params] = useSearchParams();
  const s = useStore();
  const [open, setOpen] = useState<'longer' | 'back' | 'receipt' | 'trouble' | undefined>((params.get('do') as 'longer' | 'back' | null) ?? undefined);
  const [plan, setPlan] = useState<PlanId>('m1');
  const [when, setWhen] = useState(firstDay);
  const [slot, setSlot] = useState<Slot>(() => slotsOn(firstDay())[0] ?? SLOTS[0]!);
  const r = s.rentals.find((x) => x.id === id);
  if (!r) return <Screen><Field tone="blue"><Bar title={L('Rentals', 'किराए')} /></Field><Say id="papers" title={L('This rental is gone', 'यह किराया अब नहीं है')} action={<Go to="/rentals" className="btn btn-blue w-full">{L('All rentals', 'सारे किराए')}</Go>} /></Screen>;

  const m = MACHINES[r.kind];
  const month = monthPrice(s, r.kind, r.option);
  const longer = extend(r, plan, month);
  const unit = s.units.find((u) => u.id === r.unit);
  const here = r.status === 'here';
  const head: T2 = here ? (r.end === 0 ? ['Last day', 'आख़िरी दिन'] : r.end < 0 ? [`${days(-r.end)[0]} late`, `${days(-r.end)[1]} लेट`] : [`${days(r.end)[0]} left`, `${days(r.end)[1]} बचे`]) : r.status === 'done' ? ['Returned', 'लौटा दी'] : r.status === 'pickup' ? ['Going back', 'वापस जा रही है'] : ['Booked', 'बुक हो गई'];
  const total = s.dues.filter((d) => d.rental === r.id && d.paid !== undefined).reduce((t, d) => t + d.amount, 0);

  return (
    <Screen
      foot={here ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-tint" onClick={() => setOpen('back')}><Icon i="undo" size={20} />{L('Return it', 'वापस करें')}</button>
          <button type="button" className="btn btn-blue" onClick={() => setOpen('longer')}><Icon i="calendar" size={20} />{L('Keep longer', 'और रखें')}</button>
        </div>
      ) : r.status === 'onway' ? <Go to={`/track/${r.id}`} className="btn w-full btn-blue"><Icon i="truck" live />{L('See the van', 'वैन देखें')}</Go> : undefined}
    >
      <Field tone="blue" beats={[0.86]}>
        <Bar title={L(...itemName(r))} />
        <div className="flex items-center pl-5">
          <div className="min-w-0 flex-1"><p className="text-[2.5rem] leading-none font-extrabold tracking-tight [font-stretch:84%]">{L(...head)}</p><p className="mt-2 leading-snug">{L(...status(r))}</p></div>
          <Still id={r.kind} eager className="-my-2 h-40 w-42 flex-none" />
        </div>
        {(here || r.status === 'pickup') && (
          <div className="px-5 pb-1">
            <Pulse p={spent(r)} tone="#fff" rest="rgb(255 255 255 / 0.4)" h={34} gap={40} label={L(`${days(Math.max(0, r.end))[0]} left`, `${days(Math.max(0, r.end))[1]} बचे`)} />
            <div className="t-sm mt-1 flex justify-between"><span>{day(r.start, lang, false)}</span><span>{day(r.end, lang, false)}</span></div>
          </div>
        )}
      </Field>

      {r.status === 'new' && (
        <Section><Notice i="clock">{L('The shop is choosing who brings it. You get a message as soon as they do.', 'दुकान तय कर रही है कौन लाएगा। तय होते ही आपको संदेश मिलेगा।')}</Notice><div className="mt-2.5"><Sure again={L('Tap again to cancel', 'रद्द करने के लिए फिर छुएँ')} onDone={() => { act.cancel(r.id); go('/rentals', 'tab', true); }}>{L('Cancel this booking', 'बुकिंग रद्द करें')}</Sure></div></Section>
      )}
      {r.status === 'pickup' && <Section><Notice i="truck">{L('Keep every part ready: cables, pipes, remote. The deposit comes back after a quick check.', 'सारे हिस्से तैयार रखें: तार, नली, रिमोट। जाँच के बाद जमा राशि वापस मिलेगी।')}</Notice></Section>}
      {r.kind === 'cylinder' && here && <Section><Go to="/medicines?tab=refill" className="btn w-full btn-white"><Icon i="wind" size={20} />{L('Order a refill', 'रिफिल मँगाएँ')}</Go></Section>}

      {here && (
        <Section title={L('Something wrong with it?', 'कोई दिक़्क़त है?')}>
          <Contact text={L(`Hello, there is a problem with my ${low(m.name[0])}.`, `नमस्ते, मेरी ${m.name[1]} में दिक़्क़त है।`)} />
          <button type="button" className="btn mt-2 w-full btn-white" onClick={() => setOpen('trouble')}><Icon i="wrench" size={20} />{L('Tell the shop what is wrong', 'दुकान को दिक़्क़त बताएँ')}</button>
        </Section>
      )}

      {r.status !== 'done' && (
        <Section title={L('How to use it', 'कैसे चलाएँ')} trail={<Listen text={m.steps.map((x, i) => `${i + 1}. ${L(...x)}`).join(' ')} />}><Steps steps={m.steps} /></Section>
      )}

      <Section title={L('Papers and money', 'काग़ज़ और पैसे')}>
        <Facts
          rows={[
            r.unit ? [L('Machine', 'मशीन'), L(...unitLabel(r.unit))] : false,
            unit ? [L('Cleaned and checked', 'साफ़ और जाँची गई'), day(unit.cleaned, lang)] : false,
            [L('Rent', 'किराया'), <>{rupee(r.rent)} <span className="font-normal text-soft">{L(PLANS[r.plan].name[0], PLANS[r.plan].name[1])}</span></>],
            [L('Deposit', 'जमा राशि'), r.status === 'done' ? L(`${rupee(r.deposit)}, sent back`, `${rupee(r.deposit)}, वापस`) : rupee(r.deposit)],
            [L('Paid', 'भुगतान'), r.paid ? (r.method === 'cash' ? L('Yes, in cash', 'हाँ, नकद') : L('Yes, by UPI', 'हाँ, यूपीआई से')) : L('At the door', 'दरवाज़े पर')],
          ]}
        />
        <button type="button" className="btn mt-2 w-full btn-tint" onClick={() => setOpen('receipt')}><Icon i="receipt" size={20} />{L('Receipt and agreement', 'रसीद और समझौता')}</button>
      </Section>

      <Sheet open={open === 'longer'} onClose={() => setOpen(undefined)} title={L('Keep it longer', 'और रखें')} foot={<button type="button" className="btn w-full btn-blue" onClick={() => { act.extend(r.id, plan); cheer(); setOpen(undefined); }}>{L(`Pay ${rupee(longer.price)} and keep it`, `${rupee(longer.price)} दें और रखें`)}</button>}>
        <Choose label={L('For how long', 'कितने दिन के लिए')} value={plan} onPick={setPlan} items={(Object.keys(PLANS) as PlanId[]).map((p) => ({ v: p, name: L(...PLANS[p].name), sub: rupee(planPrice(month, p)) }))} />
        <p className="mt-4 text-[1.0625rem] leading-snug">{L(`It stays until ${day(longer.end, 'en', false)}. The deposit stays the same.`, `${day(longer.end, 'hi', false)} तक आपके पास रहेगी। जमा राशि वही रहेगी।`)}</p>
      </Sheet>

      <Sheet open={open === 'back'} onClose={() => setOpen(undefined)} title={L('We come and take it', 'हम आकर ले जाएँगे')} foot={<button type="button" className="btn w-full btn-blue" onClick={() => { act.collect(r.id, slotAt(when, slot)); cheer(); setOpen(undefined); }}>{L('Plan the pickup', 'पिकअप तय करें')}</button>}>
        <div className="[&_.scroll-x]:-mx-5 [&_.scroll-x]:px-5"><Days value={when} from={firstDay()} n={8} onPick={(d) => { setWhen(d); if (!slotsOn(d).includes(slot)) setSlot(slotsOn(d)[0]!); }} /></div>
        <div className="mt-3"><Slots day={when} value={slot} onPick={setSlot} /></div>
        <p className="mt-4 leading-snug text-soft">{L(`Your ${rupee(r.deposit)} deposit comes back after a quick check.`, `जाँच के बाद ${rupee(r.deposit)} जमा राशि वापस मिलेगी।`)}</p>
      </Sheet>

      <Sheet open={open === 'trouble'} onClose={() => setOpen(undefined)} title={L('What is wrong?', 'क्या दिक़्क़त है?')}>
        <Notice i="alarm" tone="red">{L('If the patient is in trouble, look after them first and call 108.', 'मरीज़ को तकलीफ़ हो तो पहले उन्हें सँभालें और 108 पर फ़ोन करें।')}</Notice>
        <List className="mt-3">{TROUBLE.map((t) => <Row key={t[0]} title={L(...t)} onTap={() => { act.trouble(r.id, t); setOpen(undefined); }} />)}</List>
      </Sheet>

      <Sheet open={open === 'receipt'} onClose={() => setOpen(undefined)} title={L('Receipt', 'रसीद')} foot={<a className="btn w-full btn-tint" href={waLink(L(`City Health Care Solution\n${itemName(r)[0]}\nRent ${rupee(total || r.rent)}, deposit ${rupee(r.deposit)}\n${day(r.start, 'en', false)} to ${day(r.end, 'en', false)}`, `सिटी हेल्थ केयर सॉल्यूशन\n${itemName(r)[1]}\nकिराया ${rupee(total || r.rent)}, जमा राशि ${rupee(r.deposit)}\n${day(r.start, 'hi', false)} से ${day(r.end, 'hi', false)}`))} target="_blank" rel="noreferrer"><Icon i="share" size={20} />{L('Share on WhatsApp', 'व्हाट्सऐप पर भेजें')}</a>}>
        <p className="mb-3 text-soft">{L(...NEHA)}, {day(r.start, lang, false)} {L('to', 'से')} {day(r.end, lang, false)}</p>
        <Bill lines={[[L(...itemName(r)), total || r.rent, r.extended ? L('With the extra time', 'बढ़ाए दिनों के साथ') : undefined], [L('Deposit', 'जमा राशि'), r.deposit, L('Comes back when the machine does', 'मशीन लौटते ही वापस')], [L('Delivery and fitting', 'डिलीवरी और फ़िटिंग'), 0]]} total={L('Total', 'कुल')} />
        {r.proof.sign && <figure className="mt-3 rounded-tile bg-white p-3"><img src={r.proof.sign} alt={L('Signature', 'साइन')} className="h-24 w-full object-contain" /><figcaption className="t-sm text-center text-soft">{L('Signed on this phone', 'इसी फ़ोन पर साइन किया')}</figcaption></figure>}
      </Sheet>
    </Screen>
  );
}
