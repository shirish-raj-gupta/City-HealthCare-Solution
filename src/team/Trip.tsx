import { Suspense, lazy } from 'react';
import { useParams } from 'react-router';
import { AREAS } from '../data/agra';
import { VANS } from '../data/catalog';
import { VEHICLES, placeName } from '../data/seed';
import { act, useStore } from '../data/store';
import type { Trip as TripT } from '../data/types';
import { legs, tripPos } from '../family/Ambulance';
import { cheer, tap } from '../lib/device';
import { day, rupee } from '../lib/format';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { SketchNote } from '../ui/Map';
import { Pulse } from '../ui/Pulse';
import { Icon } from '../ui/icons';
import { Bar, Field, Go, MapBack, Say, Screen, useGo } from '../ui/kit';
import { CallFamily, Facts, floorName, minutesLeft, mins, slotName, useNow } from '../ui/parts';

const MapLive = lazy(() => import('../three/MapLive'));

/** The ambulance driver's screen: one big button for whatever comes next. */
export function Trip() {
  const { id = '' } = useParams();
  const L = useL();
  const { go } = useGo();
  useNow();
  const t = useStore((s) => s.trips.find((x) => x.id === id));
  const patient = useStore((s) => s.patient);
  const v = VEHICLES.find((x) => x.id === t?.vehicle);
  if (!t || !v || t.status === 'cancelled')
    return <Screen><Field tone="red"><Bar title={L('Ambulance trip', 'एम्बुलेंस यात्रा')} onBack={() => go('/team', 'tab', true)} /></Field><Say id="ambulance" title={L('This trip was cancelled', 'यह यात्रा रद्द हो गई')} action={<Go to="/team" how="tab" className="btn btn-red w-full">{L('My other jobs', 'मेरे बाकी काम')}</Go>} /></Screen>;
  const place = placeName(t.to);
  const way = legs(t);
  const riding = t.status === 'riding' || t.status === 'reached';
  const leg = riding ? way.then : way.first;
  const p = t.status === 'planned' ? 0 : tripPos(id)();
  const left = mins(minutesLeft(riding ? t.km : way.km, p));
  const pick: T2 = t.to === 'home' ? placeName('sn') : [t.from, AREAS[t.from][1]];
  const next: Partial<Record<TripT['status'], { head: T2; b: T2; to: TripT['status'] }>> = {
    planned: { head: [`${day(t.day ?? 0, 'en')}, ${t.slot ?? ''}`, `${day(t.day ?? 0, 'hi')}, ${slotName(t.slot)[1]}`], b: ['Start the trip', 'यात्रा शुरू करें'], to: 'coming' },
    assigned: { head: ['A patient needs you', 'मरीज़ को आपकी ज़रूरत है'], b: ['Start driving', 'निकलें'], to: 'coming' },
    coming: { head: [`${left[0]} to the patient`, `मरीज़ तक ${left[1]}`], b: ['I am at the door', 'दरवाज़े पर हूँ'], to: 'arrived' },
    arrived: { head: ['Bring the patient out', 'मरीज़ को बाहर लाएँ'], b: ['Patient is in the van', 'मरीज़ वैन में हैं'], to: 'riding' },
    riding: { head: [`${left[0]} to ${place[0]}`, `${place[1]} तक ${left[1]}`], b: ['We have reached', 'पहुँच गए'], to: 'reached' },
  };
  const x = next[t.status];
  return (
    <main className="absolute inset-0 flex flex-col bg-page">
      <div className="relative min-h-0 flex-1">
        <Suspense fallback={<div className="absolute inset-0 bg-[#c9d9f7]" />}>
          <MapLive key={riding ? 'b' : 'a'} className="absolute inset-0" ride={{ ...leg, van: 'ambulance', start: riding ? (t.to === 'home' ? 'hospital' : 'home') : 'shop', end: riding ? (t.to === 'home' ? 'home' : 'hospital') : t.to === 'home' ? 'hospital' : 'home', names: [riding ? L('Picked up', 'यहाँ से') : L('Shop', 'दुकान'), riding ? L(...place) : L(...pick)] }} at={() => (useStore.getState().trips.find((y) => y.id === id)?.status === 'planned' ? 0 : tripPos(id)())} label={L('Way of the ambulance', 'एम्बुलेंस का रास्ता')} />
        </Suspense>
        <MapBack />
        <CallFamily who={t.who} className="btn btn-sm absolute top-[calc(0.5rem+var(--top))] right-2 bg-white text-red-deep shadow-float"><Icon i="phone" size={19} />{L('Family', 'परिवार')}</CallFamily>
      </div>
      <section className="z-10 -mt-6 max-h-[64%] flex-none overflow-y-auto rounded-t-[1.75rem] bg-page px-5 pt-5 pb-[calc(1rem+var(--bottom))] shadow-float">
        <h1 className="t-hero" aria-live="polite">{x ? L(...x.head) : L('Trip finished', 'यात्रा पूरी')}</h1>
        <Pulse p={t.status === 'arrived' || t.status === 'reached' ? 1 : p} tone="var(--color-red)" h={28} className="mt-1" />
        <Facts
          className="mt-3"
          rows={[
            [L('Patient', 'मरीज़'), t.mine ? L(`${patient.name[0]}, ${patient.age}`, `${patient.name[1]}, ${patient.age}`) : L(...t.who)],
            t.says.length > 0 && [t.day === undefined ? L('What happened', 'क्या हुआ') : L('Reason', 'किस काम से'), t.says.map((y) => L(...y)).join(', ')],
            !riding && [L('Pick up', 'यहाँ से लेना है'), `${t.address ? `${t.address}, ` : ''}${L(...pick)}`],
            !riding && !!t.floor && [L('Floor', 'मंज़िल'), `${L(...floorName(t.floor))}, ${t.lift ? L('has a lift', 'लिफ़्ट है') : L('no lift, take the stair chair', 'लिफ़्ट नहीं, सीढ़ी वाली कुर्सी लें')}`],
            t.mine && [L('Allergies', 'एलर्जी'), <span key="a" className="text-red-deep">{L(...patient.allergies)}</span>],
            [L('Take to', 'कहाँ ले जाना है'), L(...place)],
            t.status === 'reached' && [L('Collect', 'पैसे लेने हैं'), rupee(t.fare)],
            t.status !== 'reached' && [L('Van', 'वैन'), `${L(...VANS[t.van].name)}, ${v.plate}`],
          ]}
        />
        {x ? (
          <button type="button" className="btn btn-red mt-4 w-full" onClick={() => { tap(); act.trip(t.id, x.to); }}><Icon i="ambulance" live={t.status} />{L(...x.b)}</button>
        ) : <button type="button" className="btn btn-green mt-4 w-full" onClick={() => { cheer(); go('/team', 'tab', true); }}><Icon i="rupee" size={21} />{L(`Got ${rupee(t.fare)}, finish`, `${rupee(t.fare)} मिले, पूरा करें`)}</button>}
        <p className="t-xs mt-3 text-soft"><SketchNote /></p>
      </section>
    </main>
  );
}
