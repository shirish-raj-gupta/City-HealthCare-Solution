import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { AREAS } from '../data/agra';
import { MACHINES, SERVICES, SHOP } from '../data/catalog';
import type { KindId } from '../data/catalog';
import { TEAM } from '../data/seed';
import { act, itemName, say, useStore } from '../data/store';
import type { Card, Mode } from '../data/types';
import { availability, startsAt } from '../family/Rent';
import { status } from '../family/Rentals';
import { callLink, hush, listen, speak } from '../lib/device';
import { days, low, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { TRY, answer } from '../logic/assistant';
import { dueThisWeek, onDuty, unitLabel } from '../logic/rules';
import { Crescents } from '../ui/Logo';
import { Room, inRoom } from '../ui/Room';
import { Sos } from '../ui/Sos';
import { Units } from '../ui/Units';
import { Icon } from '../ui/icons';
import { Bar, Field, Go, Still, Tag, useGo } from '../ui/kit';
import type { Tone } from '../ui/kit';
import { Contact, List, Listen, Row, Steps } from '../ui/parts';

const TONE: Record<Mode, { field: Tone; mine: string }> = { family: { field: 'blue', mine: 'bg-blue' }, team: { field: 'plum', mine: 'bg-plum' }, owner: { field: 'navy', mine: 'bg-navy' } };
const FIRST: Record<Mode, T2> = {
  family: ['How is the patient? What did the doctor ask for?', 'मरीज़ कैसे हैं? डॉक्टर ने क्या लाने को कहा?'],
  team: ['Ask about your next job or a machine', 'अगले काम या किसी मशीन के बारे में पूछिए'],
  owner: ['Ask about any machine, family or payment', 'किसी भी मशीन, परिवार या पैसे के बारे में पूछिए'],
};

/** Saathi, the assistant. Type or speak, in Hindi, English or a mix. */
export function Ask() {
  const L = useL();
  const lang = useLang();
  const mode = useStore((s) => s.mode);
  const chat = useStore((s) => s.chats[s.mode]);
  const aloud = useStore((s) => s.aloud);
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  /** What has been heard so far. Undefined when not listening. */
  const [ear, setEar] = useState<string>();
  const stop = useRef<(() => void) | undefined>(undefined);
  const end = useRef<HTMLDivElement>(null);
  const { field, mine } = TONE[mode];

  const send = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    hush();
    act.chat(mode, { me: true, text: [t, t] });
    setText('');
    setBusy(true);
    setTimeout(() => {
      const r = answer(t, useStore.getState());
      act.chat(mode, r);
      setBusy(false);
      if (useStore.getState().aloud) void speak(r.text[lang === 'hi' ? 1 : 0], lang);
    }, 450);
  };
  const hear = async () => {
    hush();
    setEar('');
    let over = false;
    stop.current = await listen(lang, (t, final) => {
      if (over) return;
      if (!final) return setEar(t);
      over = true;
      setEar(undefined);
      if (t) send(t);
      else say(['I could not hear that. Try again, or type it.', 'सुनाई नहीं दिया। फिर बोलें या लिखें।']);
    });
    if (stop.current || over) return;
    setEar(undefined);
    say(['Voice does not work here. Please type.', 'यहाँ आवाज़ काम नहीं करती। लिखकर पूछें।']);
  };

  useEffect(() => {
    if (!params.has('mic')) return;
    const t = setTimeout(() => {
      setParams({}, { replace: true });
      void hear();
    }, 350);
    return () => clearTimeout(t);
    // Runs once for a visit that asked for the microphone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => { stop.current?.(); hush(); }, []);
  useEffect(() => void end.current?.scrollIntoView({ block: 'end' }), [chat.length, busy]);

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="z-10 flex-none">
        <Field tone={field} beats={ear !== undefined || busy ? [0.2, 0.5, 0.8] : [0.5]}>
          <Bar
            title={L('Saathi', 'साथी')}
            sub={L('From the shop’s records', 'दुकान के रिकॉर्ड से')}
            trail={
              <>
                <button type="button" aria-pressed={aloud} aria-label={L('Read answers aloud', 'जवाब बोलकर सुनाएँ')} onClick={() => { if (aloud) hush(); act.aloud(); }} className="icon-btn aria-pressed:bg-white aria-pressed:text-navy"><Icon i="speak" live={aloud && 'on'} /></button>
                {chat.length > 0 && <button type="button" className="icon-btn" aria-label={L('Clear this chat', 'बातचीत मिटाएँ')} onClick={() => act.clearChat(mode)}><Icon i="bin" size={22} /></button>}
              </>
            }
          />
        </Field>
      </div>

      <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-6">
        {chat.length === 0 && (
          <div className="up">
            <div className="flex items-center gap-4 px-1 pt-1 pb-5">
              <Crescents size={76} busy={ear !== undefined} className="flex-none" />
              <h2 className="t-h1">{L(...FIRST[mode])}</h2>
            </div>
            <List>{TRY[mode].map((t) => <Row key={t[0]} title={<span className="font-medium">{L(...t)}</span>} onTap={() => send(L(...t))} trail={<Icon i="send" size={19} className="text-blue" />} />)}</List>
            <p className="t-sm mt-4 px-1 text-soft">{L('Saathi knows this shop’s machines, prices and bookings. For doses and settings, ask your doctor.', 'साथी को इस दुकान की मशीनें, दाम और बुकिंग पता हैं। दवा की मात्रा और सेटिंग डॉक्टर से पूछें।')}</p>
          </div>
        )}
        <div role="log" aria-live="polite" className="space-y-5 pt-1">
          {chat.map((m) =>
            m.me ? (
              <p key={m.id} className={`up ml-auto w-fit max-w-[86%] rounded-[1.25rem] rounded-br-md px-4 py-2.5 text-[1.0625rem] leading-snug text-white ${mine}`}>{L(...m.text)}</p>
            ) : (
              <div key={m.id} className="up">
                <div className="flex gap-2.5">
                  <Crescents size={26} className="mt-0.5 flex-none" />
                  <p className="min-w-0 flex-1 text-[1.0625rem] leading-snug font-medium">{L(...m.text)}</p>
                </div>
                {m.cards && <Cards cards={m.cards} />}
              </div>
            ),
          )}
          {busy && <Crescents size={34} busy />}
        </div>
        <div ref={end} className="h-px" />
      </main>

      <div className="z-10 flex-none bg-white px-3 pt-2.5 pb-[calc(0.625rem+var(--bottom))] shadow-[0_-1px_0_var(--color-line)]">
        {ear !== undefined ? (
          <div className="flex items-center gap-3.5 py-1 pl-1.5" role="status">
            <Crescents size={54} busy className="flex-none" />
            <p className="t-h3 min-w-0 flex-1">{ear || L('Listening. Speak now.', 'सुन रहे हैं। बोलिए।')}</p>
            <button type="button" className="btn btn-sm btn-red flex-none" onClick={() => stop.current?.()}><Icon i="stop" size={18} />{L('Done', 'बस')}</button>
          </div>
        ) : (
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <label className="min-w-0 flex-1">
              <span className="sr-only">{L('Your question', 'आपका सवाल')}</span>
              <input className="input bg-page shadow-none" value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="send" autoComplete="off" placeholder={L('Type here, or tap the mic', 'यहाँ लिखें या माइक छुएँ')} />
            </label>
            {text.trim() ? (
              <button type="submit" className={`grid size-13 flex-none cursor-pointer place-items-center rounded-ctl text-white ${mine}`} aria-label={L('Send', 'भेजें')}><Icon i="send" live /></button>
            ) : (
              <button type="button" className={`grid size-13 flex-none cursor-pointer place-items-center rounded-ctl text-white ${mine}`} aria-label={L('Speak', 'बोलें')} onClick={hear}><Icon i="mic" /></button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------- What an answer can show ---------- */

const ROWS = new Set<Card['t']>(['machine', 'care', 'staff']);

function Cards({ cards }: { cards: Card[] }) {
  const rows = cards.filter((c) => ROWS.has(c.t));
  return (
    <div className="mt-3 space-y-2.5">
      {rows.length > 0 && <List>{rows.map((c, i) => <One key={i} c={c} />)}</List>}
      {cards.filter((c) => !ROWS.has(c.t)).map((c, i) => <One key={i} c={c} />)}
    </div>
  );
}

const Line = ({ art, title, sub, children }: { art: string; title: string; sub: string; children?: ReactNode }) => (
  <div className="rounded-tile bg-white p-3">
    <div className="flex items-center gap-3">
      <Still id={art} className="size-15 flex-none" />
      <div className="min-w-0 flex-1"><p className="t-h3">{title}</p><p className="t-sm text-soft">{sub}</p></div>
    </div>
    {children && <div className="mt-2.5 grid grid-cols-2 gap-2">{children}</div>}
  </div>
);

function One({ c }: { c: Card }) {
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const s = useStore();
  switch (c.t) {
    case 'machine': {
      const m = MACHINES[c.kind];
      const a = availability(s, c.kind);
      return <Row art={c.kind} to={`/rent/${c.kind}`} title={L(...m.name)} sub={m.enquire ? L('Price from the shop', 'दाम दुकान से') : L(`From ${rupee(startsAt(s, c.kind))} a month`, `${rupee(startsAt(s, c.kind))} महीने से`)} trail={<Tag tone={a.tone}>{a.short(lang)}</Tag>} />;
    }
    case 'care':
      return <Row art={SERVICES[c.service].art} to={`/care/${c.service}`} title={L(...SERVICES[c.service].name)} sub={L(...SERVICES[c.service].line)} />;
    case 'staff': {
      const on = onDuty(s.care, c.id, 0);
      const off = TEAM[c.id].off.includes(0);
      return <Row face={c.id} to={s.mode === 'owner' ? '/owner/roster' : undefined} title={L(...TEAM[c.id].name)} sub={L(...TEAM[c.id].job)} trail={<Tag tone={on ? 'plum' : off ? 'amber' : 'green'}>{on ? L('On duty', 'ड्यूटी पर') : off ? L('Day off', 'छुट्टी') : L('Free today', 'आज ख़ाली')}</Tag>} />;
    }
    case 'room': {
      const have = new Set(s.rentals.filter((r) => r.mine && r.status !== 'done').map((r) => r.kind));
      const want = c.kinds.filter((k) => !have.has(k));
      const things = [...new Set<KindId | 'nurse'>([...c.kinds, ...have, ...(c.nurse ? (['nurse'] as const) : [])])].filter(inRoom).map((id) => ({ id }));
      const fill = () => act.basket(want.map((kind) => ({ kind, option: MACHINES[kind].options[0]!.id })));
      const nurse = c.nurse ? '&nurse=1' : '';
      return (
        <div className="overflow-hidden rounded-tile bg-blue p-3 text-white">
          <Room items={things} label={L('The room with everything in it', 'सब चीज़ों के साथ कमरा')} className="mx-auto w-[86%]" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-sm bg-white/16 text-white active:bg-white/28" onClick={() => { fill(); go(`/icu?ask=1${nurse}`); }}>{L('Change it', 'बदलें')}</button>
            <button type="button" className="btn btn-sm btn-white" onClick={() => { if (!want.length) return go(c.nurse ? '/care/nurse' : '/rentals'); fill(); go(`/book?plan=m1${nurse}`); }}>{want.length ? L('Book this', 'यही बुक करें') : c.nurse ? L('Book the nurse', 'नर्स बुक करें') : L('See rentals', 'किराए देखें')}</button>
          </div>
        </div>
      );
    }
    case 'rental': {
      const r = s.rentals.find((x) => x.id === c.id);
      if (!r) return null;
      return (
        <Line art={r.kind} title={L(...itemName(r))} sub={L(...status(r))}>
          {r.status === 'here' ? (
            <>
              <Go to={`/rentals/${r.id}?do=back`} className="btn btn-sm btn-tint">{L('Return it', 'वापस करें')}</Go>
              <Go to={`/rentals/${r.id}?do=longer`} className="btn btn-sm btn-blue">{L('Keep longer', 'और रखें')}</Go>
            </>
          ) : <Go to={r.status === 'onway' ? `/track/${r.id}` : `/rentals/${r.id}`} className="btn btn-sm btn-tint col-span-2">{L('Open it', 'खोलें')}</Go>}
        </Line>
      );
    }
    case 'late': {
      const r = s.rentals.find((x) => x.id === c.id);
      if (!r) return null;
      const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
      return (
        <Line art={r.kind} title={`${L(...r.who)}, ${L(...name)}`} sub={L(`${days(Math.max(0, -r.end))[0]} late, ${r.area}`, `${days(Math.max(0, -r.end))[1]} लेट, ${AREAS[r.area][1]}`)}>
          <a className="btn btn-sm btn-tint" href={callLink(SHOP.phones[0])}><Icon i="phone" size={19} />{L('Call', 'फ़ोन')}</a>
          <button type="button" className="btn btn-sm btn-navy" disabled={!!r.reminded} onClick={() => act.remind(r.id)}><Icon i={r.reminded ? 'done' : 'bell'} size={19} live={r.reminded} />{r.reminded ? L('Reminded', 'याद दिलाया') : L('Remind', 'याद दिलाएँ')}</button>
        </Line>
      );
    }
    case 'steps':
      return (
        <div>
          <Steps steps={MACHINES[c.kind].steps} />
          <div className="mt-2"><Listen text={MACHINES[c.kind].steps.map((x, i) => `${i + 1}. ${L(...x)}`).join(' ')} /></div>
        </div>
      );
    case 'sos':
      return <div className="rounded-tile bg-red p-3"><Sos /></div>;
    case 'shop':
      return (
        <div className="rounded-tile bg-white p-3">
          <div className="mb-3 flex items-center gap-3"><Still id="shop" className="h-16 w-20 flex-none" /><address className="t-sm not-italic">{L(...SHOP.address)}</address></div>
          <Contact text={L('Hello, I need help.', 'नमस्ते, मुझे मदद चाहिए।')} />
        </div>
      );
    case 'stock':
      return (
        <div className="rounded-tile bg-white p-3">
          <Units kind={c.kind} />
          <Go to={`/owner/stock?kind=${c.kind}`} className="btn btn-sm btn-tint mt-2.5 w-full">{L(`All ${low(MACHINES[c.kind].tag[0])} machines`, `सारी ${MACHINES[c.kind].tag[1]} मशीनें`)}</Go>
        </div>
      );
    case 'dues': {
      const list = dueThisWeek(s.dues).sort((a, b) => a.day - b.day);
      return (
        <div>
          <List>{list.slice(0, 3).map((d) => <Row key={d.id} title={L(...d.who)} sub={L(...d.what)} trail={<span className={`t-h3 ${d.day < 0 ? 'text-red-deep' : ''}`}>{rupee(d.amount)}</span>} />)}</List>
          <Go to="/owner/payments" className="btn btn-sm btn-tint mt-2 w-full">{L(`See all ${list.length}`, `सभी ${list.length} देखें`)}</Go>
        </div>
      );
    }
    case 'go':
      return <Go to={c.to} className="btn btn-sm btn-tint w-full">{L(...c.label)}<Icon i="go" size={19} /></Go>;
  }
}
