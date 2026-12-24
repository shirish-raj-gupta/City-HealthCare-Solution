import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, useRouteError } from 'react-router';
import { renderSVG } from 'uqr';
import { SHOP } from '../data/catalog';
import { NEHA, STAFF, TEAM } from '../data/seed';
import { act, tick, useStore } from '../data/store';
import type { Mode } from '../data/types';
import { askToNotify, callLink, native, onNotificationTap, waLink } from '../lib/device';
import { ago } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { Crescents, Mark, Wordmark } from './Logo';
import { Icon } from './icons';
import type { IconName } from './icons';
import { Bar, Field, Go, HeadsUp, Say, Screen, Sheet, Snack, Still, Sure, homeOf, useGo } from './kit';
import type { Tone } from './kit';

interface Tab { to: string; i: IconName; name: T2; big?: true }
const TABS: Record<Mode, Tab[]> = {
  family: [
    { to: '/home', i: 'home', name: ['Home', 'घर'] },
    { to: '/rent', i: 'equipment', name: ['Equipment', 'मशीनें'] },
    { to: '/ambulance', i: 'ambulance', name: ['Ambulance', 'एम्बुलेंस'], big: true },
    { to: '/care', i: 'care', name: ['Care', 'देखभाल'] },
    { to: '/rentals', i: 'rentals', name: ['Rentals', 'किराए'] },
  ],
  team: [
    { to: '/team', i: 'truck', name: ['Today', 'आज'] },
    { to: '/team/scan', i: 'scan', name: ['Scan', 'स्कैन'] },
    { to: '/team/duty', i: 'care', name: ['Duty', 'ड्यूटी'] },
  ],
  owner: [
    { to: '/owner', i: 'home', name: ['Today', 'आज'] },
    { to: '/owner/rentals', i: 'calendar', name: ['Rentals', 'किराए'] },
    { to: '/owner/stock', i: 'boxes', name: ['Stock', 'स्टॉक'] },
    { to: '/owner/dispatch', i: 'truck', name: ['Dispatch', 'गाड़ियाँ'] },
    { to: '/owner/more', i: 'more', name: ['More', 'और'] },
  ],
};

function Tabs() {
  const L = useL();
  const mode = useStore((s) => s.mode);
  const { pathname } = useLocation();
  const tabs = TABS[mode];
  if (!tabs.some((t) => t.to === pathname)) return null;
  return (
    <nav aria-label={L('Main', 'मुख्य')} className="relative z-20 flex-none bg-white px-1 pb-(--bottom) shadow-[0_-1px_0_var(--color-line)]">
      <ul className="flex">
        {tabs.map((t) => {
          const on = t.to === pathname;
          return (
            <li key={t.to} className="min-w-0 flex-1">
              <Go to={t.to} how="tab" replace={on} aria-current={on ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 pt-2 pb-2.5 text-center text-[0.8125rem] leading-tight ${on ? 'font-bold' : 'font-medium'} ${t.big ? 'text-red-deep' : on ? 'text-navy' : 'text-soft'}`}>
                {t.big ? (
                  <span className={`relative -mt-7 grid size-14.5 place-items-center rounded-full text-white ring-5 ring-white transition-colors active:bg-red-deep ${on ? 'bg-red-deep' : 'bg-red'}`}><Icon i={t.i} size={27} live={on && 'on'} /></span>
                ) : (
                  <span className="relative grid h-8 w-15 place-items-center">
                    {on && <motion.span layoutId="tab" transition={{ type: 'spring', duration: 0.42, bounce: 0.18 }} className={`absolute inset-0 rounded-full ${t.i === 'care' ? 'bg-plum-tint' : 'bg-blue-tint'}`} />}
                    <Icon i={t.i} size={24} live={on && 'on'} className="relative" />
                  </span>
                )}
                <span className="w-full truncate px-0.5">{L(...t.name)}</span>
              </Go>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ---------- Header tools on every tab ---------- */

export function Tools({ ask = true }: { ask?: boolean }) {
  const L = useL();
  const n = useStore((s) => s.notes.filter((x) => x.to === s.mode && !x.read).length);
  const [open, setOpen] = useState(false);
  const face = useStore((s) => (s.mode === 'family' ? 'elder' : s.mode === 'team' ? s.staff : 'shop'));
  return (
    <div className="flex flex-none items-center">
      {ask && <Go to="/ask" className="icon-btn" aria-label={L('Ask Saathi, the assistant', 'साथी से पूछें')}><Crescents size={29} tone="#fff" /></Go>}
      <Go to="/notes" className="icon-btn relative" aria-label={L(`Messages, ${n} new`, `संदेश, ${n} नए`)}>
        <Icon i="bell" live={n || false} />
        {n > 0 && <span className="absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-[0.8125rem] leading-none font-extrabold text-navy">{n}</span>}
      </Go>
      <button type="button" className="icon-btn" aria-label={L('You, language and settings', 'आप, भाषा और सेटिंग')} onClick={() => setOpen(true)}>
        <span className="grid size-10 place-items-end overflow-hidden rounded-full bg-white"><Still id={face} className={face === 'shop' ? 'm-auto size-8' : 'mx-auto size-9'} eager /></span>
      </button>
      <You open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

/** Title block of a tab. */
export const TabHead = ({ tone, title, sub, children, beats }: { tone: Tone; title: string; sub?: string; children?: React.ReactNode; beats?: number[] }) => (
  <Field tone={tone} beats={beats}>
    <div className="flex items-start gap-2 pt-2 pr-2 pl-5">
      <h1 className="t-hero min-w-0 flex-1 pt-1.5">{title}</h1>
      <Tools />
    </div>
    {sub && <p className="px-5 text-[1.0625rem] leading-snug">{sub}</p>}
    {children}
  </Field>
);

const MODES: { m: Mode; art: string; name: T2; line: T2 }[] = [
  { m: 'family', art: 'elder', name: ['Family', 'परिवार'], line: ['Book, track, extend and call', 'बुक करें, देखें, बढ़ाएँ, फ़ोन करें'] },
  { m: 'team', art: 'truck', name: ['Team', 'टीम'], line: ['Deliveries, nurses, ambulance', 'डिलीवरी, नर्स, एम्बुलेंस'] },
  { m: 'owner', art: 'shop', name: ['Shop owner', 'दुकान मालिक'], line: ['Every machine, rupee and trip', 'हर मशीन, हर रुपया, हर गाड़ी'] },
];

export function Languages() {
  const lang = useLang();
  return (
    <div role="radiogroup" aria-label="Language, भाषा" className="grid grid-cols-2 gap-2">
      {(['en', 'hi'] as const).map((l) => (
        <button key={l} type="button" lang={l} role="radio" aria-checked={lang === l} onClick={() => act.lang(l)} className={`btn ${lang === l ? 'btn-navy' : 'btn-white'}`}>{l === 'en' ? 'English' : 'हिन्दी'}</button>
      ))}
    </div>
  );
}

export function You({ open, onClose }: { open: boolean; onClose: () => void }) {
  const L = useL();
  const { go } = useGo();
  const mode = useStore((s) => s.mode);
  const staff = useStore((s) => s.staff);
  const name = mode === 'family' ? NEHA : mode === 'team' ? TEAM[staff].name : (['Pankaj Sharma', 'पंकज शर्मा'] as T2);
  return (
    <Sheet open={open} onClose={onClose} title={L(...name)}>
      <h3 className="mb-2 font-semibold">{L('See the app as', 'ऐप ऐसे देखें')}</h3>
      <ul className="overflow-hidden rounded-tile bg-white">
        {MODES.map(({ m, art, name: n, line }) => (
          <li key={m} className="not-first:border-t not-first:border-line">
            <button type="button" aria-pressed={mode === m} onClick={() => { onClose(); if (m !== mode) { act.mode(m); go(homeOf(m), 'tab'); } }} className="flex w-full cursor-pointer items-center gap-3 p-3 text-left active:bg-blue-tint">
              <span className={`grid size-14 flex-none place-items-center overflow-hidden rounded-2xl ${mode === m ? 'bg-yellow' : 'bg-blue-tint'}`}><Still id={art} className={art === 'elder' ? 'mt-2 size-12' : 'size-13'} /></span>
              <span className="min-w-0 flex-1"><span className="t-h3 block">{L(...n)}</span><span className="t-sm text-soft">{L(...line)}</span></span>
              {mode === m && <Icon i="done" className="text-green" live />}
            </button>
          </li>
        ))}
      </ul>
      {mode === 'team' && (
        <>
          <h3 className="mt-5 mb-2 font-semibold">{L('Signed in as', 'कौन काम कर रहा है')}</h3>
          <div className="flex flex-wrap gap-2">{STAFF.map((id) => <button key={id} type="button" aria-pressed={staff === id} className="chip" onClick={() => act.as(id)}>{L(...TEAM[id].name)}</button>)}</div>
        </>
      )}
      <h3 className="mt-5 mb-2 font-semibold">{L('Language', 'भाषा')}</h3>
      <Languages />
      <div className="mt-5 grid grid-cols-2 gap-2">
        <a className="btn btn-tint" href={callLink(SHOP.phones[0])}><Icon i="phone" size={20} />{L('Call shop', 'फ़ोन करें')}</a>
        <a className="btn btn-tint" href={waLink(L('Hello, I need help with the app.', 'नमस्ते, ऐप में मदद चाहिए।'), SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" size={20} />WhatsApp</a>
      </div>
      <div className="mt-2"><Sure again={L('Tap again to clear your changes', 'मिटाने के लिए फिर छुएँ')} onDone={() => { act.reset(); onClose(); go('/home', 'tab'); }}><Icon i="refresh" size={20} />{L('Start the demo again', 'डेमो फिर से शुरू करें')}</Sure></div>
      <p className="t-sm mt-4 text-soft">{L('This is a demo. People, prices and counts are samples. Payments and WhatsApp messages are not really sent.', 'यह डेमो है। लोग, दाम और गिनती नमूने हैं। पैसे और व्हाट्सऐप संदेश सच में नहीं जाते।')}</p>
    </Sheet>
  );
}

/* ---------- Messages ---------- */

export function Notes() {
  const L = useL();
  const lang = useLang();
  const mode = useStore((s) => s.mode);
  const all = useStore((s) => s.notes);
  const [unread] = useState(() => new Set(all.filter((n) => !n.read).map((n) => n.id)));
  useEffect(() => void act.read(mode), [mode]);
  const list = all.filter((n) => n.to === mode);
  return (
    <Screen>
      <Field tone={mode === 'family' ? 'blue' : mode === 'team' ? 'plum' : 'navy'}><Bar title={L('Messages', 'संदेश')} /></Field>
      {list.length === 0 && <Say id="bell" title={L('No messages yet', 'अभी कोई संदेश नहीं')}>{L('News about your machines, nurse and ambulance comes here.', 'मशीन, नर्स और एम्बुलेंस की ख़बर यहाँ आएगी।')}</Say>}
      <ul className="px-4">
        {list.map((n) => (
          <li key={n.id} className="not-first:border-t not-first:border-line">
            <Go to={n.link ?? homeOf(mode)} className="flex items-start gap-3 py-3.5">
              <span className={`grid size-11 flex-none place-items-center rounded-xl ${n.icon === 'alarm' || n.icon === 'ambulance' ? 'bg-red-tint text-red-deep' : n.icon === 'heart' || n.icon === 'notes' ? 'bg-plum-tint text-plum' : 'bg-blue-tint text-blue-deep'}`}><Icon i={n.icon as IconName} live={unread.has(n.id)} /></span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="flex items-baseline justify-between gap-2"><span className="font-bold">{L(...n.title)}</span><span className="t-xs flex-none text-soft">{ago(n.at, lang)}</span></span>
                <span className="t-sm">{L(...n.body)}</span>
              </span>
              {unread.has(n.id) && <span className="mt-2 size-2.5 flex-none rounded-full bg-red"><span className="sr-only">{L('New', 'नया')}</span></span>}
            </Go>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- Frame ---------- */

function Offline() {
  const L = useL();
  const [off, setOff] = useState(!navigator.onLine);
  useEffect(() => {
    const read = () => setOff(!navigator.onLine);
    window.addEventListener('online', read);
    window.addEventListener('offline', read);
    return () => { window.removeEventListener('online', read); window.removeEventListener('offline', read); };
  }, []);
  if (!off) return null;
  return <p role="status" className="t-sm flex flex-none items-center justify-center gap-2 bg-yellow px-4 pt-[calc(0.375rem+var(--top))] pb-1.5 text-center font-semibold"><Icon i="offline" size={18} live />{L('No internet. Calls and SMS still work.', 'इंटरनेट नहीं है। फ़ोन और SMS चलेंगे।')}</p>;
}

/** Beside the phone on a large screen: how to try the demo, and a code to open it on a real phone. */
function Beside() {
  const L = useL();
  const here = location.href.split('#')[0]!;
  const local = /localhost|127\.0\.0\.1/.test(here);
  const steps: T2[] = [
    ['As the family, book a wheelchair.', 'परिवार बनकर एक व्हीलचेयर बुक करें।'],
    ['Tap your picture, switch to Shop owner, and give the job to Rakesh.', 'अपनी तस्वीर छूकर दुकान मालिक बनें और काम राकेश को दें।'],
    ['Switch to Team, scan the machine, take the signature.', 'टीम बनें, मशीन स्कैन करें, साइन लें।'],
    ['Go back to Family. The wheelchair is in the room.', 'फिर परिवार बनें। व्हीलचेयर कमरे में है।'],
  ];
  return (
    <>
      <aside className="absolute top-1/2 right-[calc(50%+16.5rem)] hidden w-72 -translate-y-1/2 xl:block">
        <Mark size={76} />
        <p className="mt-4 text-[1.75rem]"><Wordmark /></p>
        <p className="mt-2 text-soft">{L(...SHOP.line)}</p>
        <h2 className="t-h3 mt-8">{L('Try the whole loop', 'पूरा चक्कर आज़माएँ')}</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5 marker:font-bold marker:text-red">{steps.map((s) => <li key={s[0]}>{L(...s)}</li>)}</ol>
      </aside>
      {!local && (
        <aside className="absolute top-1/2 left-[calc(50%+16.5rem)] hidden w-56 -translate-y-1/2 xl:block">
          <div className="rounded-tile bg-white p-4 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: renderSVG(here, { border: 0, blackColor: '#0b1f5c' }) }} />
          <p className="mt-3 text-soft">{L('Point your phone’s camera here to open it on your phone.', 'फ़ोन पर खोलने के लिए कैमरा यहाँ दिखाएँ।')}</p>
        </aside>
      )}
    </>
  );
}

/** What someone sees after the owner turns their access off. */
function Locked() {
  const L = useL();
  const name = useStore((s) => TEAM[s.staff].name);
  return (
    <Screen>
      <TabHead tone="plum" title={L('Your access is off', 'आपका ऐप बंद है')} sub={L(`${name[0]}, only the shop owner can turn it on again.`, `${name[1]}, इसे सिर्फ़ दुकान मालिक चालू कर सकते हैं।`)} />
      <Say id="papers" title={L('Nothing here can be opened', 'यहाँ कुछ नहीं खुलेगा')} action={<a className="btn btn-plum w-full" href={callLink(SHOP.phones[0])}><Icon i="phone" size={20} />{L('Call the shop', 'दुकान को फ़ोन करें')}</a>}>{L('Families’ names and addresses stay with the shop.', 'परिवारों के नाम और पते दुकान के पास ही रहते हैं।')}</Say>
    </Screen>
  );
}

export function Shell() {
  const lang = useLang();
  const locked = useStore((s) => s.mode === 'team' && s.blocked.includes(s.staff));
  const nav = useNavigate();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const clock = setInterval(() => tick(), 500);
    void SplashScreen.hide().catch(() => {});
    if (useStore.getState().started) void askToNotify();
    onNotificationTap(({ mode, link }) => {
      act.mode(mode as Mode);
      void nav(link ?? homeOf(mode as Mode));
    });
    const back = native
      ? App.addListener('backButton', ({ canGoBack }) => {
          const sheet = [...document.querySelectorAll('dialog[open]')].pop() as HTMLDialogElement | undefined;
          if (sheet) return sheet.close();
          const at = location.hash.slice(1);
          const base = homeOf(useStore.getState().mode);
          if (at === base || at === '/welcome') return void App.minimizeApp();
          if (canGoBack && !TABS[useStore.getState().mode].some((t) => t.to === at)) return history.back();
          document.documentElement.dataset.go = 'tab';
          void nav(base, { viewTransition: true });
        })
      : undefined;
    return () => {
      clearInterval(clock);
      void back?.then((b) => b.remove());
    };
  }, [nav]);
  return (
    <>
      <div className="phone">
        <div className="flex h-full flex-col">
          <Offline />
          <div className="relative min-h-0 flex-1">{locked ? <Locked /> : <Outlet />}</div>
          {!locked && <Tabs />}
        </div>
        <Snack />
        <HeadsUp />
      </div>
      <Beside />
    </>
  );
}

export function Oops() {
  const L = useL();
  const error = useRouteError();
  console.error(error);
  return (
    <div className="phone grid place-items-center">
      <Say id="wheelchair" title={L('This screen did not open', 'यह स्क्रीन नहीं खुली')} action={<a className="btn btn-blue w-full" href="./">{L('Go to the start', 'शुरू में जाएँ')}</a>}>{L('Your bookings are safe on this phone.', 'आपकी बुकिंग फ़ोन में सुरक्षित हैं।')}</Say>
    </div>
  );
}
