import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { AREAS } from '../data/agra';
import { SERVICES, SHIFTS } from '../data/catalog';
import type { Shift } from '../data/catalog';
import { STAFF, TEAM } from '../data/seed';
import { act, say, useStore } from '../data/store';
import type { Care, StaffId } from '../data/types';
import { cheer } from '../lib/device';
import { day, days, onDay, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { clash, onDuty } from '../logic/rules';
import type { Clash } from '../logic/rules';
import { CARERS } from '../team/Today';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Field, Notice, Screen, Section, Sheet, Switch } from '../ui/kit';
import { Face, Facts, List, Row } from '../ui/parts';
import { Dates, Lane, Strip, wide } from './Timeline';
import type { Board } from './Timeline';
import { Person } from './pick';

const B: Board = { from: 0, n: 12, w: 52, name: 96 };
const LOOK: Record<Shift, { look: string; i: IconName; name: T2 }> = {
  '12d': { look: 'bg-plum-tint text-plum', i: 'sun', name: ['Day', 'दिन'] },
  '12n': { look: 'bg-night text-white', i: 'moon', name: ['Night', 'रात'] },
  '24': { look: 'bg-plum text-white', i: 'home', name: ['24 hours', '24 घंटे'] },
  visit: { look: 'bg-white text-plum shadow-[inset_0_0_0_2px_var(--color-plum)]', i: 'clock', name: ['Visit', 'एक बार'] },
};
const NURSES = STAFF.filter((id) => CARERS.includes(TEAM[id].role));

/** Why somebody cannot take a duty, in words. */
export const reason = (x: Clash): T2 =>
  x.why === 'off' ? [`Day off, ${onDay(x.day, 'en')}`, `${day(x.day, 'hi')} को छुट्टी`]
  : x.why === 'busy' ? [`With ${x.care!.who[0]}, ${onDay(x.day, 'en')}`, `${day(x.day, 'hi')} को ${x.care!.who[1]} के यहाँ`]
  : [`Needs rest after ${x.care!.who[0]}`, `${x.care!.who[1]} के बाद आराम चाहिए`];

export function Roster() {
  const L = useL();
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<string | undefined>(params.get('for') ?? undefined);
  const waiting = s.care.filter((c) => !c.staff);
  const on = NURSES.filter((id) => onDuty(s.care, id, 0)).length;
  const close = () => { setOpen(undefined); setParams({}, { replace: true }); };
  return (
    <Screen
      className="@container !overflow-x-auto"
      head={<Field tone="navy"><Bar title={L('Duty roster', 'ड्यूटी चार्ट')} sub={L(`${on} of ${NURSES.length} are in homes today`, `${NURSES.length} में से ${on} आज घरों में हैं`)} /></Field>}
    >
      <div data-wide style={{ width: wide(B) }}>
        {waiting.length > 0 && (
          <div className="sticky left-0 w-[100cqw] pb-3">
            <Section title={L('Nobody chosen yet', 'अभी कोई नहीं चुना')}>
              <List>{waiting.map((c) => <Row key={c.id} i={LOOK[c.shift].i} tone="plum" title={L(...c.who)} sub={`${L(...SERVICES[c.service].name)}, ${L(`${onDay(c.start, 'en')}, ${days(c.days)[0]}`, `${day(c.start, 'hi')}, ${days(c.days)[1]}`)}`} trail={<button type="button" className="btn btn-sm btn-tint-plum relative z-10" onClick={() => setOpen(c.id)}>{L('Choose', 'चुनें')}</button>} />)}</List>
            </Section>
          </div>
        )}
        <Dates b={B} />
        <ul>
          {NURSES.map((id) => (
            <Lane key={id} b={B} h={64} name={<span className="min-w-0 pl-4 leading-tight"><span className="t-h3 block truncate">{L(...TEAM[id].name)}</span><span className="t-xs block text-soft">{L(...ROLE[TEAM[id].role as keyof typeof ROLE])}</span></span>}>
              {TEAM[id].off.filter((d) => d < B.n).map((d) => <span key={d} className="t-xs absolute inset-y-3.5 grid place-items-center rounded-xl bg-line font-semibold text-soft" style={{ left: d * B.w + 1, width: B.w - 2 }}>{L('Off', 'छुट्टी')}</span>)}
              {s.care.filter((c) => c.staff === id).map((c) => <Strip key={c.id} tight b={B} start={c.start} end={c.start + c.days - 1} look={LOOK[c.shift].look} i={LOOK[c.shift].i} text={L(...c.who)} label={L(`${TEAM[id].name[0]} with ${c.who[0]}, ${LOOK[c.shift].name[0]}, ${day(c.start, 'en')}, ${days(c.days)[0]}`, `${TEAM[id].name[1]}, ${c.who[1]} के यहाँ, ${LOOK[c.shift].name[1]}, ${day(c.start, 'hi')}, ${days(c.days)[1]}`)} onTap={() => setOpen(c.id)} />)}
            </Lane>
          ))}
        </ul>
        <ul className="sticky left-0 flex w-[100cqw] flex-wrap gap-x-5 gap-y-2 px-4 pt-5">
          {(Object.keys(LOOK) as Shift[]).sort().map((x) => <li key={x} className="t-sm flex items-center gap-2"><span className={`grid h-7 w-8 place-items-center rounded-lg ${LOOK[x].look}`}><Icon i={LOOK[x].i} size={16} /></span>{L(...LOOK[x].name)}</li>)}
        </ul>
        <p className="t-sm sticky left-0 w-[100cqw] px-4 pt-3 text-soft">{L('Tap a bar to see the family, or to send someone else.', 'परिवार देखने या किसी और को भेजने के लिए पट्टी छुएँ।')}</p>
      </div>
      <Duty c={s.care.find((c) => c.id === open)} onClose={close} />
    </Screen>
  );
}

const ROLE: Record<'nurse' | 'attendant' | 'physio', T2> = { nurse: ['Nurse', 'नर्स'], attendant: ['Attendant', 'अटेंडेंट'], physio: ['Physio', 'फ़िज़ियो'] };

/** One booking for care: who needs it, and who can go. Nobody can be sent to two homes at once. */
function Duty({ c, onClose }: { c?: Care; onClose: () => void }) {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const list = c ? NURSES.filter((id) => TEAM[id].role === SERVICES[c.service].role).map((id) => ({ id, x: clash(s.care, id, TEAM[id].off, c.start, c.days, c.shift, c.id), shut: s.blocked.includes(id) })).sort((a, b) => Number(!!a.x || a.shut) - Number(!!b.x || b.shut)) : [];
  const send = (id: StaffId) => { act.sendCare(c!.id, id); cheer(); onClose(); };
  return (
    <Sheet open={!!c} onClose={onClose} title={c && L(...c.who)}>
      {c && (
        <>
          <Facts
            rows={[
              [L('Needs', 'ज़रूरत'), L(...SERVICES[c.service].name)],
              [L('Where', 'कहाँ'), L(c.area, AREAS[c.area][1])],
              [L('Hours', 'समय'), `${L(...LOOK[c.shift].name)}, ${L(...SHIFTS[c.shift].time)}`],
              [L('Days', 'दिन'), L(`${day(c.start, 'en')}, ${days(c.days)[0]}`, `${day(c.start, 'hi')} से ${days(c.days)[1]}`)],
              [L('Price', 'दाम'), rupee(c.price)],
            ]}
          />
          <h3 className="mt-5 mb-2 font-semibold">{c.staff ? L('Send someone else', 'किसी और को भेजें') : L('Who can go', 'कौन जा सकता है')}</h3>
          {list.every((p) => p.x || p.shut) && <div className="mb-2"><Notice i="warn" tone="amber">{L('Nobody is free on all these days. Call the family to change the day or hours.', 'इन सब दिनों में कोई ख़ाली नहीं। दिन या समय बदलने के लिए परिवार को फ़ोन करें।')}</Notice></div>}
          <div role="radiogroup" aria-label={L('Person', 'व्यक्ति')} className="space-y-2">
            {list.map(({ id, x, shut }) => <Person key={id} id={id} on={c.staff === id} bad={!!x || shut} onPick={() => (c.staff === id ? onClose() : send(id))} note={c.staff === id ? L('Going now', 'यही तय हैं') : shut ? L('App access is off', 'ऐप बंद है') : x ? L(...reason(x)) : L(`Free on ${c.days === 1 ? day(c.start, 'en') : 'all these days'}`, c.days === 1 ? `${day(c.start, lang)} ख़ाली` : 'इन सब दिनों में ख़ाली')} />)}
          </div>
        </>
      )}
    </Sheet>
  );
}

/* ---------- Who may open the app ---------- */

export function Access() {
  const L = useL();
  const blocked = useStore((s) => s.blocked);
  const flip = (id: StaffId) => {
    const off = !blocked.includes(id);
    act.block(id);
    say(off ? [`${TEAM[id].name[0]}’s app is locked`, `${TEAM[id].name[1]} का ऐप बंद हुआ`] : [`${TEAM[id].name[0]} can use the app again`, `${TEAM[id].name[1]} का ऐप फिर चालू हुआ`], () => act.block(id));
  };
  return (
    <Screen>
      <Field tone="navy"><Bar title={L('Staff access', 'स्टाफ़ का ऐप')} sub={L(`${STAFF.length - blocked.length} of ${STAFF.length} can open the app`, `${STAFF.length} में से ${STAFF.length - blocked.length} ऐप खोल सकते हैं`)} /></Field>
      <Section>
        <p className="mb-3">{L('When someone leaves, turn them off. Their app locks at once, and they cannot be given work.', 'कोई काम छोड़े तो बंद कर दें। उनका ऐप तुरंत बंद होगा और उन्हें काम नहीं दिया जा सकेगा।')}</p>
        <ul className="overflow-hidden rounded-tile bg-white">
          {STAFF.map((id) => {
            const off = blocked.includes(id);
            return (
              <li key={id} className="flex items-center gap-3 p-3 not-first:border-t not-first:border-line">
                <Face id={id} className={`size-13 ${off ? 'opacity-50 grayscale' : ''}`} />
                <div className="min-w-0 flex-1"><p className="t-h3">{L(...TEAM[id].name)}</p><p className={`t-sm ${off ? 'font-semibold text-red-deep' : 'text-soft'}`}>{off ? L('Locked out', 'बंद है') : L(...TEAM[id].job)}</p></div>
                <Switch on={!off} onFlip={() => flip(id)} label={L(`${TEAM[id].name[0]} can use the app`, `${TEAM[id].name[1]} का ऐप`)} />
              </li>
            );
          })}
        </ul>
        <p className="t-sm mt-3 text-soft">{L('Try it: turn Rakesh off, then open the Team side as Rakesh.', 'आज़माएँ: राकेश को बंद करें, फिर टीम में राकेश बनकर देखें।')}</p>
      </Section>
    </Screen>
  );
}
