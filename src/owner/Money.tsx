import { useState } from 'react';
import { AREAS } from '../data/agra';
import type { Area } from '../data/agra';
import { KINDS, MACHINES, SHOP } from '../data/catalog';
import { INCOME } from '../data/seed';
import { act, monthPrice, useStore } from '../data/store';
import type { Due } from '../data/types';
import { cheer, tap, waLink } from '../lib/device';
import { day, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { Lang, T2 } from '../lib/i18n';
import { dueThisWeek, holder, stock, sum } from '../logic/rules';
import { Icon } from '../ui/icons';
import { Bar, Field, Go, Money, Say, Screen, Section, Sheet } from '../ui/kit';
import { Facts, List, Reach, Row } from '../ui/parts';

/* ---------- What is owed ---------- */

export function Payments() {
  const L = useL();
  const lang = useLang();
  const dues = useStore((s) => s.dues);
  const [open, setOpen] = useState<string>();
  const week = dueThisWeek(dues);
  const owed = dues.filter((d) => d.paid === undefined).sort((a, b) => a.day - b.day);
  const got = dues.filter((d) => d.paid !== undefined).sort((a, b) => b.paid! - a.paid!);
  const groups: { name: T2; list: Due[] }[] = [
    { name: ['Late', 'लेट'], list: owed.filter((d) => d.day < 0) },
    { name: ['Today', 'आज'], list: owed.filter((d) => d.day === 0) },
    { name: ['This week', 'इस हफ़्ते'], list: owed.filter((d) => d.day > 0 && d.day <= 6) },
    { name: ['Later', 'बाद में'], list: owed.filter((d) => d.day > 6) },
  ];
  return (
    <Screen>
      <Field tone="navy" beats={[0.5, 0.86]}>
        <Bar title={L('Payments', 'पैसे')} />
        <div className="px-5"><Money n={sum(week)} className="text-[3rem] leading-none font-extrabold tracking-tight [font-stretch:84%]" /><p className="mt-1.5 text-[1.0625rem]">{week.length ? L(`to collect this week, from ${week.length} ${week.length === 1 ? 'family' : 'families'}`, `इस हफ़्ते लेने हैं, ${week.length} परिवारों से`) : L('Nothing left to collect this week', 'इस हफ़्ते कुछ लेना बाकी नहीं')}</p></div>
      </Field>
      {!owed.length && <Say id="pay" title={L('Everyone has paid', 'सबने पैसे दे दिए')}>{L('New rent shows here two days before it is due.', 'नया किराया देने से दो दिन पहले यहाँ दिखेगा।')}</Say>}
      {groups.filter((g) => g.list.length).map((g) => (
        <Section key={g.name[0]} title={L(...g.name)}>
          <List>
            {g.list.map((d) => (
              <Row key={d.id} i="rupee" tone={d.day < 0 ? 'red' : d.day === 0 ? 'amber' : 'blue'} title={L(...d.who)} sub={<>{L(...d.what)}{d.day !== 0 && <span className="block">{d.day < 0 ? L(`Due since ${day(d.day, 'en', false)}`, `${day(d.day, 'hi', false)} से बाकी`) : day(d.day, lang)}</span>}</>} onTap={() => setOpen(d.id)} trail={<span className="t-h2 flex-none tabular-nums">{rupee(d.amount)}</span>} />
            ))}
          </List>
        </Section>
      ))}
      {got.length > 0 && <Section title={L('Received', 'मिल गए')}><List>{got.slice(0, 8).map((d) => <Row key={d.id} i="check" tone="green" title={L(...d.who)} sub={`${L(...d.what)}, ${L(onDay(d.paid!, 'en'), day(d.paid!, 'hi'))}`} trail={<span className="flex-none text-right"><span className="t-h3 block tabular-nums">{rupee(d.amount)}</span><span className="t-xs text-soft">{d.method === 'cash' ? L('Cash', 'नकद') : L('UPI', 'यूपीआई')}</span></span>} />)}</List></Section>}
      <Got d={dues.find((d) => d.id === open)} onClose={() => setOpen(undefined)} />
    </Screen>
  );
}

function Got({ d, onClose }: { d?: Due; onClose: () => void }) {
  const L = useL();
  const take = (how: 'upi' | 'cash') => { act.paid(d!.id, how); cheer(); onClose(); };
  return (
    <Sheet open={!!d} onClose={onClose} title={d && L(`${rupee(d.amount)} from ${d.who[0]}`, `${d.who[1]} से ${rupee(d.amount)}`)} foot={d && <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-green" onClick={() => take('upi')}>{L('Got it by UPI', 'यूपीआई से मिला')}</button><button type="button" className="btn btn-green" onClick={() => take('cash')}>{L('Got it in cash', 'नकद मिला')}</button></div>}>
      {d && (
        <>
          <Facts rows={[[L('For', 'किसका'), L(...d.what)], [L('Due', 'कब देना है'), L(day(d.day, 'en'), day(d.day, 'hi'))]]} />
          <h3 className="mt-5 mb-2 font-semibold">{L('Ask for it', 'याद दिलाएँ')}</h3>
          <Reach who={d.who} text={L(`Hello, ${rupee(d.amount)} for ${d.what[0]} ${d.day < 0 ? 'was' : 'is'} due ${day(d.day, 'en', false)}. You can pay by UPI or cash. ${SHOP.name[0]}, ${SHOP.phones[0]}`, `नमस्ते, ${d.what[1]} के ${rupee(d.amount)} ${day(d.day, 'hi', false)} को देने ${d.day < 0 ? 'थे' : 'हैं'}। यूपीआई या नकद दे सकते हैं। ${SHOP.name[1]}, ${SHOP.phones[0]}`)} />
          {d.rental && <Go to={`/owner/rentals/${d.rental}`} className="btn btn-white mt-2 w-full">{L('Open the rental', 'किराया खोलें')}</Go>}
        </>
      )}
    </Sheet>
  );
}

/* ---------- Reports ---------- */

/** The last six full months, oldest first. */
const monthOf = (i: number, lang: Lang, width: 'short' | 'long') => {
  const d = new Date();
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: width }).format(new Date(d.getFullYear(), d.getMonth() - INCOME.length + i, 15));
};

export function Reports() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const [at, setAt] = useState(INCOME.length - 1);
  const [n, before] = [INCOME[at]!, INCOME[at - 1]];
  const top = Math.max(...INCOME);
  const month = (l: Lang) => monthOf(at, l, 'long');

  const own = KINDS.filter((k) => s.units.some((u) => u.kind === k));
  const earn = own.map((k) => ({ k, n: s.units.filter((u) => u.kind === k && holder(s.rentals, u.id)).reduce((t, u) => t + monthPrice(s, k, u.option), 0), ...stock(s.units, s.rentals, k) }));
  const byMoney = [...earn].sort((a, b) => b.n - a.n);
  const byFull = [...earn].sort((a, b) => b.out / b.total - a.out / a.total || a.free - b.free);
  const tight = byFull[0]!;
  const areas = (Object.keys(AREAS) as Area[]).map((a) => ({ a, n: s.rentals.filter((r) => r.area === a && r.status !== 'new' && r.status !== 'done').length })).sort((a, b) => b.n - a.n);
  const night = s.rentals.filter((r) => r.night).length;
  const running = byMoney.reduce((t, x) => t + x.n, 0);
  const text = L(
    `${SHOP.name[0]}\nCollected in ${month('en')}: ${rupee(n)}\nMachines out now: ${s.units.length - stock(s.units, s.rentals).free - stock(s.units, s.rentals).service} of ${s.units.length}\nTo collect this week: ${rupee(sum(dueThisWeek(s.dues)))}`,
    `${SHOP.name[1]}\n${month('hi')} में आए: ${rupee(n)}\nअभी बाहर मशीनें: ${s.units.length} में से ${s.units.length - stock(s.units, s.rentals).free - stock(s.units, s.rentals).service}\nइस हफ़्ते लेने हैं: ${rupee(sum(dueThisWeek(s.dues)))}`,
  );
  return (
    <Screen>
      <Field tone="navy" beats={[0.86]}>
        <Bar title={L('Reports', 'रिपोर्ट')} trail={<a className="icon-btn" aria-label={L('Send on WhatsApp', 'व्हाट्सऐप पर भेजें')} href={waLink(text)} target="_blank" rel="noreferrer"><Icon i="share" size={22} /></a>} />
        <div className="px-5" aria-live="polite">
          <Money n={n} className="text-[3rem] leading-none font-extrabold tracking-tight [font-stretch:84%]" />
          <p className="mt-1.5 text-[1.0625rem]">{L(`collected in ${month('en')}`, `${month('hi')} में आए`)}{before !== undefined && L(`, ${rupee(Math.abs(n - before))} ${n >= before ? 'more' : 'less'} than ${monthOf(at - 1, 'en', 'long')}`, `, ${monthOf(at - 1, 'hi', 'long')} से ${rupee(Math.abs(n - before))} ${n >= before ? 'ज़्यादा' : 'कम'}`)}</p>
        </div>
        <div role="radiogroup" aria-label={L('Month', 'महीना')} className="mt-4 flex h-46 items-end px-3">
          {INCOME.map((v, i) => (
            <button key={i} type="button" role="radio" aria-checked={at === i} aria-label={`${monthOf(i, lang, 'long')}, ${rupee(v)}`} onClick={() => { tap(); setAt(i); }} className="flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2">
              <span className={`w-6 origin-bottom rounded-t-[4px] transition-colors duration-200 ${at === i ? 'bg-yellow' : 'bg-white/40'}`} style={{ height: `${(v / top) * 82}%` }} />
              <span className={`t-sm leading-none ${at === i ? 'font-bold' : ''}`}>{monthOf(i, lang, lang === 'hi' ? 'long' : 'short')}</span>
            </button>
          ))}
        </div>
      </Field>

      <Section title={L('What earns the most', 'सबसे ज़्यादा कमाई')}>
        <p className="-mt-1 mb-3 text-soft">{L(`Rent running now: ${rupee(running)} a month.`, `अभी चल रहा किराया: ${rupee(running)} महीना।`)}</p>
        <Ranks rows={byMoney.map((x) => ({ key: x.k, name: L(...MACHINES[x.k].tag), n: x.n, text: rupee(x.n), to: `/owner/rentals?kind=${x.k}` }))} />
      </Section>

      <Section title={L('What runs out first', 'सबसे पहले क्या ख़त्म')}>
        <p className="-mt-1 mb-3 text-soft">{L(`${MACHINES[tight.k].name[0]}: ${tight.free ? `only ${tight.free} of ${tight.total} is free` : `all ${tight.total} are taken`}. Think of this one when you buy next.`, `${MACHINES[tight.k].name[1]}: ${tight.free ? `${tight.total} में से सिर्फ़ ${tight.free} ख़ाली` : `सभी ${tight.total} लगी हुई हैं`}। अगली ख़रीद में इसे देखें।`)}</p>
        <ul className="space-y-1">
          {byFull.map((x) => (
            <li key={x.k}>
              <Go to={`/owner/stock?kind=${x.k}`} how="tab" className="grid min-h-12 grid-cols-[5.75rem_1fr_4.5rem] items-center gap-3">
                <span className="font-semibold">{L(...MACHINES[x.k].tag)}</span>
                <span className="h-3 rounded-full bg-blue-tint"><span className="block h-full rounded-full bg-blue" style={{ width: `${(x.out / x.total) * 100}%` }} /></span>
                <span className="t-sm text-right tabular-nums">{L(`${x.out} of ${x.total}`, `${x.total} में ${x.out}`)}</span>
              </Go>
            </li>
          ))}
        </ul>
        <p className="t-sm mt-1 text-soft">{L('Machines out, of all you own.', 'आपकी मशीनों में से कितनी बाहर हैं।')}</p>
      </Section>

      <Section title={L('Where your machines are', 'मशीनें कहाँ हैं')}>
        <Ranks rows={areas.filter((x) => x.n).map((x) => ({ key: x.a, name: L(AREAS[x.a][0], AREAS[x.a][1]), n: x.n, text: `${x.n}` }))} />
      </Section>

      {night > 0 && <Section><Go to="/owner" how="tab" className="flex items-center gap-4 rounded-tile bg-night p-4 text-white"><Icon i="moon" size={34} live className="text-yellow" /><span className="leading-snug"><span className="t-h2 block">{L(`${night} bookings came last night`, `कल रात ${night} बुकिंग आईं`)}</span>{L('The shop was closed. The app was not.', 'दुकान बंद थी, ऐप नहीं।')}</span></Go></Section>}
      <Section><p className="t-sm text-soft">{L('Sample figures. In the real app they come from your own bookings and payments.', 'ये नमूने के आँकड़े हैं। असली ऐप में आपकी बुकिंग और पैसों से बनेंगे।')}</p></Section>
    </Screen>
  );
}

/** Longest first, one colour, the number at the end of each bar. */
function Ranks({ rows }: { rows: { key: string; name: string; n: number; text: string; to?: string }[] }) {
  const top = Math.max(1, ...rows.map((r) => r.n));
  const line = (r: (typeof rows)[number]) => (
    <>
      <span className="font-semibold">{r.name}</span>
      <span className="flex min-w-0 items-center gap-2"><span className="h-5 rounded-r-[4px] bg-blue" style={{ width: `calc((100% - 5rem) * ${r.n / top})` }} /><span className="font-semibold tabular-nums">{r.text}</span></span>
    </>
  );
  const box = 'grid grid-cols-[5.75rem_1fr] items-center gap-3';
  return <ul className="space-y-1">{rows.map((r) => <li key={r.key}>{r.to ? <Go to={r.to} how="tab" className={`${box} min-h-12`}>{line(r)}</Go> : <div className={`${box} min-h-10`}>{line(r)}</div>}</li>)}</ul>;
}
