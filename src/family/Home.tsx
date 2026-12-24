import { useEffect, useState } from 'react';
import { MACHINES, SHOP } from '../data/catalog';
import { NEHA, TEAM } from '../data/seed';
import { act, mine, rideAt, useStore } from '../data/store';
import type { Rental } from '../data/types';
import { askToNotify, callLink, waLink } from '../lib/device';
import { clock, day, days, low } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { onDuty, spent, stock } from '../logic/rules';
import { Mark, Wordmark } from '../ui/Logo';
import { Pulse } from '../ui/Pulse';
import { Room, inRoom } from '../ui/Room';
import type { RoomItem } from '../ui/Room';
import { Icon } from '../ui/icons';
import { Field, Go, More, Screen, Section, Still, Text, useGo } from '../ui/kit';
import { Languages, Tools } from '../ui/shell';
import { LiveTrip, running } from './Ambulance';

/* ---------- First opening ---------- */

const FOR: { call: T2; name: T2 }[] = [
  { call: ['Papa', 'पापा'], name: ['My father', 'मेरे पिता'] },
  { call: ['Mummy', 'मम्मी'], name: ['My mother', 'मेरी माँ'] },
  { call: ['Dada ji', 'दादा जी'], name: ['A grandparent', 'दादा-दादी, नाना-नानी'] },
  { call: ['', ''], name: ['Myself or someone else', 'ख़ुद या कोई और'] },
];

const SHOW: RoomItem['id'][] = ['bed', 'concentrator', 'monitor', 'nurse', 'wheelchair'];

export function Welcome() {
  const L = useL();
  const { go } = useGo();
  const [step, setStep] = useState(0);
  const [n, setN] = useState(0);
  const [phone, setPhone] = useState('');
  const [bad, setBad] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(SHOW.length, x + 1)), 520);
    return () => clearInterval(t);
  }, []);
  const enter = (mode: 'family' | 'team' | 'owner') => {
    act.start();
    act.mode(mode);
    void askToNotify();
    go(mode === 'family' ? '/home' : `/${mode}`, 'tab', true);
  };
  const next = () => {
    if (step === 1 && !/^[6-9]\d{9}$/.test(phone)) return setBad(true);
    if (step === 1) act.address({ phone });
    setStep(step + 1);
  };
  return (
    <Screen
      className="bg-white"
      foot={
        step < 2 ? (
          <>
            <button type="button" className="btn btn-blue w-full" onClick={next}>{step === 0 ? L('Start', 'शुरू करें') : L('Continue', 'आगे बढ़ें')}<Icon i="go" size={20} /></button>
            {step === 0 && (
              <div className="mt-1 flex justify-center gap-1">
                <button type="button" className="min-h-12 px-3 font-semibold text-blue-deep" onClick={() => enter('owner')}>{L('I run the shop', 'दुकान मेरी है')}</button>
                <button type="button" className="min-h-12 px-3 font-semibold text-blue-deep" onClick={() => enter('team')}>{L('I am on the team', 'मैं टीम में हूँ')}</button>
              </div>
            )}
          </>
        ) : undefined
      }
    >
      <Field tone="blue" beats={[0.17, 0.5, 0.83].slice(0, step + 1)} dots={[0.17, 0.5, 0.83].slice(step + 1)}>
        <div className="flex items-center gap-3 px-5 pt-4">
          <span className="grid size-12 place-items-center rounded-full bg-white"><Mark size={38} /></span>
          <p className="text-[1.1875rem]"><Wordmark light /></p>
        </div>
        <Room items={SHOW.slice(0, n).map((id) => ({ id }))} label={L('A bedroom with a hospital bed, oxygen, a monitor, a nurse and a wheelchair', 'कमरे में हॉस्पिटल बेड, ऑक्सीजन, मॉनिटर, नर्स और व्हीलचेयर')} className={`mx-auto transition-[width] duration-500 ease-(--ease-out-expo) ${step ? 'w-[62%]' : '-ml-[3%] w-[106%]'}`} />
      </Field>
      <div key={step} className="up px-5">
        {step === 0 && (
          <>
            <h1 className="t-hero">{L('A hospital room, set up in your home', 'अस्पताल जैसी सुविधा, आपके घर पर')}</h1>
            <p className="mt-2 mb-5 text-soft">{L('Beds, oxygen, nurses and ambulance from one shop in Agra, day and night.', 'बेड, ऑक्सीजन, नर्स और एम्बुलेंस, आगरा की एक ही दुकान से, दिन-रात।')}</p>
            <Languages />
          </>
        )}
        {step === 1 && (
          <>
            <h1 className="t-hero mb-4">{L('Your phone number', 'आपका फ़ोन नंबर')}</h1>
            <Text label={L('Mobile number', 'मोबाइल नंबर')} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210" value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); setBad(false); }} onKeyDown={(e) => e.key === 'Enter' && next()} error={bad ? L('Enter a 10-digit mobile number.', '10 अंकों का मोबाइल नंबर लिखें।') : undefined} hint={L('Demo: any number works and no code is sent.', 'डेमो: कोई भी नंबर चलेगा, कोड नहीं आएगा।')} />
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="t-hero mb-4">{L('Who are you caring for?', 'आप किसकी देखभाल कर रहे हैं?')}</h1>
            <ul className="space-y-2.5">
              {FOR.map((f) => (
                <li key={f.name[0]}>
                  <button type="button" className="flex min-h-16 w-full cursor-pointer items-center justify-between rounded-ctl bg-blue-tint px-5 text-left active:bg-yellow" onClick={() => { act.patient({ call: f.call }); enter('family'); }}>
                    <span className="t-h3">{L(...f.name)}</span><Icon i="go" className="text-blue-deep" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Screen>
  );
}

/* ---------- The patient's room ---------- */

export const roomTitle = (call: T2): T2 => (call[0] ? [`${call[0]}’s room`, `${call[1]} का कमरा`] : ['The room', 'कमरा']);

const near = (r: Rental) => (r.status === 'here' ? r.end <= 7 : r.status !== 'done');

/** Rentals and the nurse on duty, as things standing in the room. Labels are dropped rather than overlapped. */
function useRoom(): RoomItem[] {
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const rentals = useStore((s) => s.rentals);
  const care = useStore((s) => s.care);
  const my = rentals.filter((r) => r.mine && r.status !== 'done' && inRoom(r.kind)).sort((a, b) => Number(near(b)) - Number(near(a)));
  let pins = 0;
  const items = my.map((r): RoomItem => {
    const here = r.status === 'here' || r.status === 'pickup';
    const pin = near(r) && pins < 3;
    if (pin) pins++;
    const sub = r.status === 'pickup' ? L('Pickup planned', 'पिकअप तय है') : here ? L(...([`${days(r.end)[0]} left`, `${days(r.end)[1]} बचे`] as T2)) : r.status === 'onway' ? L('On the way', 'रास्ते में') : `${day(r.start, lang)}${r.at ? `, ${clock(r.at, lang)}` : ''}`;
    return { id: r.kind as RoomItem['id'], ghost: !here, pin: pin ? L(...MACHINES[r.kind].tag) : undefined, sub, warn: here && r.end <= 4, onTap: () => go(r.status === 'onway' ? `/track/${r.id}` : `/rentals/${r.id}`) };
  });
  const nurse = care.find((c) => c.mine && c.staff && onDuty([c], c.staff, 0));
  if (nurse) items.push({ id: 'nurse', onTap: () => go('/care') });
  return items.filter((x, i) => items.findIndex((y) => y.id === x.id) === i);
}

export function Home() {
  const L = useL();
  const lang = useLang();
  const { go } = useGo();
  const s = useStore();
  const items = useRoom();
  const hour = new Date().getHours();
  const night = hour >= 19 || hour < 6;
  const my = mine(s).filter((r) => r.status !== 'done');
  const coming = my.find((r) => r.status === 'onway');
  const ending = my.filter((r) => r.status === 'here').sort((a, b) => a.end - b.end)[0];
  const by = coming && TEAM[coming.staff ?? 'rakesh'].name;
  const waiting = s.trips.some((t) => t.mine && running(t) && t.status !== 'riding');
  const news: T2 = waiting
    ? ['Keep the gate open and this phone free.', 'गेट खुला और यह फ़ोन ख़ाली रखें।']
    : coming
    ? rideAt(coming.ride ?? { p0: 0, secs: 1 }) >= 1
      ? [`${by![0]} is at your door with ${low(MACHINES[coming.kind].tag[0])}.`, `${by![1]} ${MACHINES[coming.kind].tag[1]} लेकर दरवाज़े पर हैं।`]
      : [`${by![0]} is bringing ${low(MACHINES[coming.kind].tag[0])} now.`, `${by![1]} ${MACHINES[coming.kind].tag[1]} लेकर आ रहे हैं।`]
    : ending && ending.end <= 7
      ? [`${MACHINES[ending.kind].tag[0]} has ${days(ending.end)[0]} left.`, `${MACHINES[ending.kind].tag[1]} के ${days(ending.end)[1]} बचे हैं।`]
      : my.length
        ? ['Everything is in place.', 'सब कुछ ठीक है।']
        : ['Add a bed, oxygen or a nurse, and it stands here.', 'बेड, ऑक्सीजन या नर्स जोड़ें, यहाँ दिखेगा।'];
  return (
    <Screen>
      <Field tone={night ? 'night' : 'blue'} beats={[0.15]}>
        <div className="flex items-center gap-2 pt-2 pr-2 pl-4">
          <span className="grid size-11 flex-none place-items-center rounded-full bg-white"><Mark size={34} /></span>
          <p className="min-w-0 flex-1 truncate font-semibold">{L(`Namaste, ${NEHA[0].split(' ')[0]}`, `नमस्ते, ${NEHA[1].split(' ')[0]}`)}</p>
          <Tools ask={false} />
        </div>
        <div className="px-5 pt-1">
          <h1 className="t-hero">{L(...roomTitle(s.patient.call))}</h1>
          <p className="mt-0.5 text-[1.0625rem]">{L(...news)}</p>
        </div>
        <Room items={items} label={L(...roomTitle(s.patient.call))} className={`-mt-2 -mb-1 -ml-[4%] w-[108%] ${night ? 'brightness-[0.92]' : ''}`} onAdd={() => go('/icu')} addLabel={L('Add', 'जोड़ें')} remember="home" />
      </Field>

      <div className="space-y-3 px-4">
        <LiveTrip />
        <div className="flex items-center gap-1.5 rounded-[1.25rem] bg-white p-1.5 shadow-float">
          <Go to="/ask" className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 pl-3 text-soft"><Icon i="search" size={22} className="text-blue" /><span className="truncate">{L('Say what the patient needs', 'मरीज़ को क्या चाहिए, बोलिए')}</span></Go>
          <Go to="/ask?mic=1" aria-label={L('Speak to Saathi', 'साथी से बोलें')} className="grid size-12 flex-none place-items-center rounded-ctl bg-blue text-white active:bg-blue-deep"><Icon i="mic" /></Go>
        </div>
      </div>

      <Section className="!mt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <Go to="/rent" className="relative row-span-2 min-h-60 overflow-hidden rounded-tile bg-blue p-4 text-white active:bg-blue-deep">
            <span className="t-h2 block">{L('Rent equipment', 'मशीन किराए पर')}</span>
            <span className="t-sm mt-1 block">{L(`${stock(s.units, s.rentals).free} machines free today`, `आज ${stock(s.units, s.rentals).free} मशीनें ख़ाली`)}</span>
            <Still id="wheelchair" className="absolute -right-4 -bottom-2 h-42 w-44" eager />
          </Go>
          <Go to="/care" className="relative min-h-29 overflow-hidden rounded-tile bg-plum p-4 text-white active:bg-plum-lift">
            <span className="t-h3 relative z-10 block max-w-[7rem]">{L('Nurse or attendant', 'नर्स या अटेंडेंट')}</span>
            <Still id="nurse" className="absolute -right-3 -bottom-1 h-24 w-24" eager />
          </Go>
          <Go to="/medicines" className="relative min-h-29 overflow-hidden rounded-tile bg-white p-4 active:bg-blue-tint">
            <span className="t-h3 relative z-10 block max-w-[6.5rem]">{L('Medicines and tests', 'दवा और जाँच')}</span>
            <Still id="medicines" className="absolute -right-2 -bottom-1 h-20 w-20" eager />
          </Go>
          <Go to="/icu" className="relative col-span-2 flex min-h-30 items-center overflow-hidden rounded-tile bg-blue-tint p-4 active:bg-[#d2def8]">
            <span className="relative z-10 block max-w-[9.5rem]"><span className="t-h2 block">{L('Home ICU', 'घर पर आईसीयू')}</span><span className="t-sm mt-1 block">{L('Build the room and see the price as you go', 'कमरा सजाएँ और साथ-साथ दाम देखें')}</span></span>
            <Still id="icu" className="absolute -right-2 -bottom-3 h-34 w-46" />
          </Go>
        </div>
      </Section>

      {my.length > 0 && (
        <Section title={L('In your home', 'आपके घर में')} trail={<More to="/rentals">{L('All', 'सभी')}</More>}>
          <ul className="overflow-hidden rounded-tile bg-white">
            {my.slice(0, 3).map((r) => (
              <li key={r.id} className="relative flex items-center gap-3 p-3 not-first:border-t not-first:border-line">
                <Still id={r.kind} className="size-15 flex-none" />
                <div className="min-w-0 flex-1">
                  <Go to={r.status === 'onway' ? `/track/${r.id}` : `/rentals/${r.id}`} className="t-h3 stretch-link">{L(...MACHINES[r.kind].name)}</Go>
                  <p className="t-sm text-soft">
                    {r.status === 'onway' ? L(`With ${by?.[0]}`, `${by?.[1]} के पास`) : r.status === 'here' ? L(`Until ${day(r.end, 'en', false)}`, `${day(r.end, 'hi', false)} तक`) : r.status === 'pickup' ? L('Pickup planned', 'पिकअप तय है') : `${day(r.start, lang)}${r.at ? `, ${clock(r.at, lang)}` : ''}`}
                  </p>
                  <Pulse p={r.status === 'onway' ? rideAt(r.ride ?? { p0: 0, secs: 1 }) : spent(r)} tone={r.end <= 4 && r.status === 'here' ? 'var(--color-red)' : undefined} h={20} gap={30} className="mt-0.5" />
                </div>
                <span className="t-h3 flex-none pl-1 text-right leading-tight">
                  {r.status === 'here' ? <>{r.end}<span className="block text-[0.8125rem] font-medium">{L(r.end === 1 ? 'day left' : 'days left', 'दिन बचे')}</span></> : r.status === 'onway' ? <span className="text-blue-deep">{L('Track', 'देखें')}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section>
        <Go to="/ambulance" className="relative flex min-h-28 items-center overflow-hidden rounded-tile bg-red p-4 text-white active:bg-red-deep">
          <span className="relative z-10 block max-w-[10rem]"><span className="t-h2 block">{L('Ambulance', 'एम्बुलेंस')}</span><span className="t-sm mt-1 block">{L('At any hour, basic to ICU', 'किसी भी समय, बेसिक से आईसीयू')}</span></span>
          <Still id="ambulance" className="absolute -right-3 -bottom-2 h-30 w-48" />
        </Go>
      </Section>

      <Section title={L('Talk to the shop', 'दुकान से बात करें')}>
        <div className="flex gap-3 rounded-tile bg-white p-4">
          <Still id="shop" className="h-20 w-24 flex-none" />
          <address className="t-sm not-italic">{L(...SHOP.address)}</address>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <a className="btn btn-tint btn-sm px-2" href={callLink(SHOP.phones[0])}><Icon i="phone" size={19} />{L('Call', 'फ़ोन')}</a>
          <a className="btn btn-tint btn-sm px-2" href={waLink(L('Hello, I need equipment at home.', 'नमस्ते, मुझे घर पर मशीन चाहिए।'), SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" size={19} />WhatsApp</a>
          <a className="btn btn-tint btn-sm px-2" href={SHOP.maps} target="_blank" rel="noreferrer"><Icon i="nav" size={19} />{L('Map', 'रास्ता')}</a>
        </div>
      </Section>
    </Screen>
  );
}
