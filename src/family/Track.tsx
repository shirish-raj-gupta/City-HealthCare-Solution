import { Suspense, lazy, useEffect } from 'react';
import { useParams } from 'react-router';
import { AREAS, kmBetween } from '../data/agra';
import { MACHINES, SHOP } from '../data/catalog';
import { TEAM } from '../data/seed';
import { act, itemName, rideAt, useStore } from '../data/store';
import { callLink, cheer, waLink } from '../lib/device';
import { low } from '../lib/format';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { SketchNote } from '../ui/Map';
import { Pulse } from '../ui/Pulse';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Field, Go, MapBack, Say, Screen, useGo } from '../ui/kit';
import { Face, minutesLeft, mins, useNow } from '../ui/parts';

const MapLive = lazy(() => import('../three/MapLive'));

/** Where a rental's van is right now, read fresh each time. */
export const vanAt = (id: string) => () => {
  const r = useStore.getState().rentals.find((x) => x.id === id);
  return r?.ride ? rideAt(r.ride) : 1;
};

export function Track() {
  const { id = '' } = useParams();
  const L = useL();
  const { go } = useGo();
  useNow();
  const r = useStore((s) => s.rentals.find((x) => x.id === id));
  useEffect(() => void act.watch(id), [id]);
  if (!r || r.status !== 'onway')
    return (
      <Screen>
        <Field tone="blue"><Bar title={L('Delivery', 'डिलीवरी')} /></Field>
        <Say id="truck" title={L('Nothing is on the way', 'अभी कुछ रास्ते में नहीं')} action={<Go to={r ? `/rentals/${r.id}` : '/rentals'} className="btn w-full btn-blue">{L('See the rental', 'किराया देखें')}</Go>} />
      </Screen>
    );
  const p = vanAt(id)();
  const there = p >= 1;
  const by = TEAM[r.staff ?? 'rakesh'].name;
  const km = kmBetween('shop', AREAS[r.area][2]);
  const left = mins(minutesLeft(km, p));
  const ready: { i: IconName; t: T2 }[] = [
    { i: 'card', t: ['Your photo ID', 'पहचान पत्र'] },
    ...(r.kind === 'bed' ? [{ i: 'home' as const, t: ['A clear space, 7 by 4 feet', '7 गुणा 4 फुट ख़ाली जगह'] as T2 }] : []),
    ...(MACHINES[r.kind].need !== 'moving' ? [{ i: 'zap' as const, t: ['A wall socket near the bed', 'बेड के पास दीवार का सॉकेट'] as T2 }] : []),
    { i: 'person', t: ['One person to learn how it runs', 'एक सदस्य, जो चलाना सीखे'] },
  ];
  return (
    <main className="absolute inset-0 flex flex-col bg-page">
      <div className="relative min-h-0 flex-1">
        <Suspense fallback={<div className="absolute inset-0 bg-[#c9d9f7]" />}>
          <MapLive className="absolute inset-0" ride={{ from: 'shop', to: AREAS[r.area][2], van: 'truck', start: 'shop', end: 'home', names: [L('Shop', 'दुकान'), L('Your home', 'आपका घर')] }} at={vanAt(id)} label={L(`Van on its way to ${r.area}`, `वैन ${AREAS[r.area][1]} की ओर`)} />
        </Suspense>
        <MapBack />
      </div>
      <section className="z-10 -mt-6 flex-none rounded-t-[1.75rem] bg-page px-5 pt-5 pb-[calc(1rem+var(--bottom))] shadow-float">
        <h1 className="t-hero" aria-live="polite">{there ? L(`${by[0]} is at your door`, `${by[1]} दरवाज़े पर हैं`) : L(`${left[0]} away`, `${left[1]} में पहुँचेंगे`)}</h1>
        <Pulse p={p} h={28} className="mt-1" />
        <div className="mt-3 flex items-center gap-3">
          <Face id={r.staff ?? 'rakesh'} />
          <div className="min-w-0 flex-1"><p className="t-h3">{L(...by)}</p><p className="t-sm text-soft">{L(`Bringing ${low(itemName(r)[0])}`, `${itemName(r)[1]} ला रहे हैं`)}</p></div>
          <a className="icon-btn bg-blue-tint text-blue-deep" aria-label={L(`Call ${by[0]}`, `${by[1]} को फ़ोन`)} href={callLink(SHOP.phones[0])}><Icon i="phone" size={22} /></a>
          <a className="icon-btn bg-blue-tint text-blue-deep" aria-label="WhatsApp" href={waLink(L('Hello, I am waiting for the delivery.', 'नमस्ते, मुझे डिलीवरी का इंतज़ार है।'), SHOP.phones[0])} target="_blank" rel="noreferrer"><Icon i="chat" size={22} /></a>
        </div>
        {there ? (
          <button type="button" className="btn mt-4 w-full btn-blue" onClick={() => { act.delivered(r.id); cheer(); go('/home', 'tab', true); }}><Icon i="done" size={21} live />{L('It is here and working', 'मशीन आ गई और चल रही है')}</button>
        ) : (
          <>
            <h2 className="t-h3 mt-4">{L('Keep ready', 'तैयार रखें')}</h2>
            <ul className="mt-1.5 grid gap-1.5">{ready.map((x) => <li key={x.t[0]} className="flex items-center gap-2.5"><Icon i={x.i} size={20} className="text-blue" />{L(...x.t)}</li>)}</ul>
          </>
        )}
        <p className="t-xs mt-3 text-soft"><SketchNote /></p>
      </section>
    </main>
  );
}
