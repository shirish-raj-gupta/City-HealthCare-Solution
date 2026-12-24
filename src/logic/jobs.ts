import { AREAS } from '../data/agra';
import type { Area } from '../data/agra';
import { MACHINES } from '../data/catalog';
import { VEHICLES, placeName } from '../data/seed';
import type { Order, Rental, StaffId, Trip } from '../data/types';
import { atHour, dayOf, low } from '../lib/format';
import type { T2 } from '../lib/i18n';
import { unitLabel } from './rules';

/** One stop for the crew: a delivery, a pickup, an order or an ambulance trip. */
export interface Job { id: string; t: 'bring' | 'take' | 'order' | 'trip'; at: number; day: number; staff?: StaffId; who: T2; area: Area; address?: string; title: T2; art: string; icon: 'truck' | 'undo' | 'wind' | 'test' | 'pill' | 'ambulance'; to: string; live: boolean }

const ORDER = {
  refill: { art: 'cylinder', icon: 'wind', title: ['Oxygen refill', 'ऑक्सीजन रिफिल'] },
  sample: { art: 'sample', icon: 'test', title: ['Blood sample', 'ख़ून का सैंपल'] },
  medicines: { art: 'medicines', icon: 'pill', title: ['Medicines', 'दवाएँ'] },
} as const;

/** Every open stop in time order, for one person or for the whole shop. */
export function jobs(s: { rentals: Rental[]; orders: Order[]; trips: Trip[] }, staff?: StaffId): Job[] {
  const out: Job[] = [];
  for (const r of s.rentals) {
    if (r.status !== 'ready' && r.status !== 'onway' && r.status !== 'pickup') continue;
    const take = r.status === 'pickup';
    const what = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
    const at = r.at ?? atHour(take ? r.end : r.start, 10);
    out.push({ id: r.id, t: take ? 'take' : 'bring', at, day: dayOf(at), staff: r.staff, who: r.who, area: r.area, address: r.address, art: r.kind, icon: take ? 'undo' : 'truck', to: `/team/job/${r.id}`, live: r.status === 'onway' || !!r.ride, title: take ? [`Collect ${low(what[0])}`, `${what[1]} वापस लाएँ`] : [`Deliver ${low(what[0])}`, `${what[1]} पहुँचाएँ`] });
  }
  for (const o of s.orders) if (o.status === 'ready') out.push({ id: o.id, t: 'order', at: atHour(o.day, o.hour), day: o.day, staff: o.staff, who: o.who, area: o.area, ...ORDER[o.type], to: `/team/job/${o.id}`, live: false });
  for (const t of s.trips) {
    if (!t.vehicle || t.status === 'reached' || t.status === 'cancelled') continue;
    const at = t.status === 'planned' ? atHour(t.day ?? 0, t.hour ?? 9) : t.t0;
    out.push({ id: t.id, t: 'trip', at, day: dayOf(at), staff: VEHICLES.find((v) => v.id === t.vehicle)?.driver, who: t.who, area: t.from, address: t.address, art: 'ambulance', icon: 'ambulance', to: `/team/trip/${t.id}`, live: t.status !== 'planned', title: [`Ambulance to ${placeName(t.to)[0]}`, `एम्बुलेंस, ${placeName(t.to)[1]}`] });
  }
  return out.filter((j) => !staff || j.staff === staff).sort((a, b) => Number(b.live) - Number(a.live) || a.at - b.at);
}

export const areaOf = (j: Pick<Job, 'area'>): T2 => [j.area, AREAS[j.area][1]];
