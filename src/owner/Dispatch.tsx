import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AREAS, NODES, along, route, smooth } from '../data/agra';
import type { Node } from '../data/agra';
import { TEAM, VEHICLES, placeName } from '../data/seed';
import { act, rideAt, useStore } from '../data/store';
import type { StaffId, Trip } from '../data/types';
import { legs, tripPos } from '../family/Ambulance';
import { clock, day, onDay } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { jobs } from '../logic/jobs';
import type { Job } from '../logic/jobs';
import { needsYou } from '../logic/rules';
import { Stop } from '../ui/Day';
import { FlatMap, SketchNote } from '../ui/Map';
import type { Marker } from '../ui/Map';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Go, Screen, Section, Tag } from '../ui/kit';
import { Face, List, minutesLeft, mins, slotName, useNow } from '../ui/parts';
import { TabHead } from '../ui/shell';
import { NeedRow } from './Today';
import { CREW, GiveJob, GiveOrder, GiveVan } from './pick';

const LIVE: Trip['status'][] = ['assigned', 'coming', 'arrived', 'riding'];
const Pin = ({ i, look, live }: { i: IconName; look: string; live?: boolean }) => <span className={`relative grid size-10 place-items-center rounded-full text-white ring-3 ring-white ${look} ${live ? 'ping' : ''}`}><Icon i={i} size={21} /></span>;

/** Everything that moves today: where each van is, and what each person does next. */
export function Dispatch() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  useNow();
  const [job, setJob] = useState<string>();
  const [order, setOrder] = useState<string>();
  const [trip, setTrip] = useState<string>();
  const all = jobs(s);
  const today = all.filter((j) => j.day <= 0);
  const moving = s.rentals.filter((r) => r.ride && (r.status === 'onway' || r.status === 'pickup'));
  const rides = s.trips.filter((t) => LIVE.includes(t.status));
  const ids = moving.map((r) => r.id).join();
  useEffect(() => void ids.split(',').filter(Boolean).forEach(act.watch), [ids]);
  const waiting = needsYou(s).filter((n) => n.t === 'trip' || n.t === 'assign' || n.t === 'order');
  const n = moving.length + rides.length;

  const ways: { from: Node; to: Node; color: string }[] = [];
  const markers: Marker[] = [{ at: NODES.shop, z: 1, size: [46, 46], el: <Pin i="shop" look="bg-navy" /> }];
  const spots = new Map<string, number>();
  for (const j of today) {
    if (j.live) continue;
    const k = spots.get(j.area) ?? 0;
    spots.set(j.area, k + 1);
    markers.push({ at: [NODES[AREAS[j.area][2]][0], NODES[AREAS[j.area][2]][1] + 0.36 + k * 0.95], z: 2, size: [44, 22], el: <span className="t-xs rounded-md bg-navy px-1.5 py-0.5 font-bold whitespace-nowrap text-white">{clock(j.at).replace(/\s.M/, '')}</span> });
  }
  for (const r of moving) {
    const to = AREAS[r.area][2];
    const p = rideAt(r.ride!);
    ways.push({ from: 'shop', to, color: '#0556c9' });
    markers.push({ at: along(smooth(route('shop', to)), p).at, z: 4, el: <Pin i="truck" look="bg-blue" live={p < 1} /> });
  }
  for (const t of rides) {
    const leg = t.status === 'riding' ? legs(t).then : legs(t).first;
    ways.push({ ...leg, color: '#c3141b' });
    markers.push({ at: along(smooth(route(leg.from, leg.to)), t.status === 'arrived' ? 1 : tripPos(t.id)()).at, z: 5, el: <Pin i="ambulance" look="bg-red" live /> });
  }

  const doing = (id: StaffId): T2 => {
    const now = all.find((j) => j.staff === id && j.live);
    if (now) return now.t === 'trip' ? ['Driving the ambulance', 'एम्बुलेंस चला रहे हैं'] : [`On the way to ${now.area}`, `${AREAS[now.area][1]} के रास्ते में`];
    const left = today.filter((j) => j.staff === id).length;
    return left ? [`${left} ${left === 1 ? 'stop' : 'stops'} left today`, `आज ${left} पड़ाव बाकी`] : ['Free today', 'आज ख़ाली'];
  };
  const back = (j: Job) => (j.t === 'bring' || j.t === 'take' ? `/owner/rentals/${j.id}` : '/owner/dispatch');

  return (
    <Screen>
      <TabHead tone="navy" title={L('On the road', 'रास्ते में')} sub={n ? L(`${n} ${n === 1 ? 'van is' : 'vans are'} moving now, ${today.length} stops today.`, `अभी ${n} गाड़ी चल रही है, आज ${today.length} पड़ाव।`) : today.length ? L(`${today.length} stops left today.`, `आज ${today.length} पड़ाव बाकी।`) : L('Every van is at the shop.', 'सारी गाड़ियाँ दुकान पर हैं।')} />
      <div className="px-4">
        <FlatMap className="relative rounded-tile" label={L('Map of Agra with your vans', 'आगरा का नक्शा, आपकी गाड़ियों के साथ')} ways={ways} markers={markers} />
        <p className="t-xs mt-1.5 text-soft"><SketchNote /></p>
      </div>

      {waiting.length > 0 && <Section title={L('Nobody has these yet', 'ये अभी किसी के पास नहीं')}><List>{waiting.map((x, i) => <NeedRow key={i} n={x} onJob={setJob} onOrder={setOrder} onTrip={setTrip} />)}</List></Section>}

      <Section title={L('Vans and ambulances', 'गाड़ियाँ और एम्बुलेंस')}>
        <List>
          {VEHICLES.map((v) => {
            const on = rides.find((t) => t.vehicle === v.id);
            const next = s.trips.find((t) => t.vehicle === v.id && t.status === 'planned');
            const left = on && mins(minutesLeft(on.status === 'riding' ? on.km : legs(on).km, tripPos(on.id)()));
            const sub: ReactNode = on ? (on.status === 'arrived' ? L(`At ${on.who[0]}’s door, ${on.from}`, `${on.who[1]} के दरवाज़े पर, ${AREAS[on.from][1]}`) : L(`${left![0]} to ${on.status === 'riding' ? placeName(on.to)[0] : on.from}`, `${on.status === 'riding' ? placeName(on.to)[1] : AREAS[on.from][1]} तक ${left![1]}`)) : next ? L(`${next.who[0]}, ${onDay(next.day ?? 0, 'en')}, ${next.slot}`, `${next.who[1]}, ${day(next.day ?? 0, 'hi')}, ${slotName(next.slot)[1]}`) : v.plate;
            return (
              <li key={v.id} className="flex items-center gap-3 p-3 not-first:border-t not-first:border-line">
                <span className={`grid size-11 flex-none place-items-center rounded-xl ${on ? 'bg-red text-white' : 'bg-red-tint text-red-deep'}`}><Icon i="ambulance" live={on?.status} /></span>
                <div className="min-w-0 flex-1"><p className="t-h3">{L(...v.name)}</p><p className="t-sm text-soft">{sub}</p></div>
                {on ? <Tag tone="red" i="alarm">{L('On a trip', 'यात्रा पर')}</Tag> : next ? <Tag tone="blue" i="calendar">{L('Booked', 'बुक है')}</Tag> : <Tag tone="green" i="check">{L('Ready', 'तैयार')}</Tag>}
              </li>
            );
          })}
        </List>
      </Section>

      {CREW.map((id) => {
        const list = all.filter((j) => j.staff === id);
        return (
          <section key={id} className="mt-7 px-4" aria-label={L(...TEAM[id].name)}>
            <div className="mb-2.5 flex items-center gap-3"><Face id={id} /><div className="min-w-0 flex-1"><h2 className="t-h2">{L(...TEAM[id].name)}</h2><p className="t-sm text-soft">{s.blocked.includes(id) ? L('App access is off', 'ऐप बंद है') : L(...doing(id))}</p></div></div>
            {list.length > 0 && <List>{list.map((j) => <Stop key={j.id} j={j} to={back(j)} />)}</List>}
          </section>
        );
      })}
      <Section><Go to="/owner/rentals" how="tab" className="btn btn-white w-full"><Icon i="calendar" size={20} />{L(`Whole calendar, from ${day(0, 'en', false)}`, `पूरा कैलेंडर, ${day(0, lang, false)} से`)}</Go></Section>

      <GiveJob r={s.rentals.find((r) => r.id === job && r.status === 'new')} onClose={() => setJob(undefined)} />
      <GiveOrder o={s.orders.find((o) => o.id === order && o.status === 'new')} onClose={() => setOrder(undefined)} />
      <GiveVan t={s.trips.find((t) => t.id === trip)} onClose={() => setTrip(undefined)} />
    </Screen>
  );
}
