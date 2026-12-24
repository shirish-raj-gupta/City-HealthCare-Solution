import { FREE_KM, MACHINES, PLANS, SERVICES, VANS } from '../data/catalog';
import type { KindId, PlanId, ServiceId, Shift, VanType } from '../data/catalog';
import type { Care, Due, Order, Rental, StaffId, Trip, Unit } from '../data/types';
import type { T2 } from '../lib/i18n';

/* ---------- Money ---------- */

const tidy = (n: number) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50);

export const planPrice = (month: number, plan: PlanId) => tidy(month * PLANS[plan].share);

/** The first ten kilometres are in the base fare. */
export const fare = (van: VanType, km: number) => VANS[van].base + Math.max(0, Math.ceil(km) - FREE_KM) * VANS[van].perKm;

export const carePrice = (service: ServiceId, shift: Shift, days: number) => (SERVICES[service].price[shift] ?? 0) * days;

/* ---------- Stock ---------- */

const HELD = new Set<Rental['status']>(['ready', 'onway', 'here', 'pickup']);

export const isLate = (r: Rental) => (r.status === 'here' || r.status === 'pickup') && r.end < 0;
export const isDueToday = (r: Rental) => (r.status === 'here' || r.status === 'pickup') && r.end === 0;

export const holder = (rentals: Rental[], unit: string) => rentals.find((r) => r.unit === unit && HELD.has(r.status));

export type UnitState = 'free' | 'out' | 'today' | 'late' | 'service';
export function unitState(u: Unit, rentals: Rental[]): UnitState {
  const r = holder(rentals, u.id);
  if (r) return isLate(r) ? 'late' : isDueToday(r) ? 'today' : 'out';
  return u.service ? 'service' : 'free';
}

export function stock(units: Unit[], rentals: Rental[], kind?: KindId) {
  const c = { total: 0, out: 0, free: 0, service: 0, today: 0, late: 0 };
  for (const u of units) {
    if (kind && u.kind !== kind) continue;
    const s = unitState(u, rentals);
    c.total++;
    if (s === 'free' || s === 'service') c[s]++;
    else {
      c.out++;
      if (s !== 'out') c[s]++;
    }
  }
  return c;
}

export const freeUnits = (units: Unit[], rentals: Rental[], kind: KindId, option?: string) =>
  units.filter((u) => u.kind === kind && unitState(u, rentals) === 'free').sort((a, b) => Number(b.option === option) - Number(a.option === option) || a.no - b.no);

/** Earliest day a machine of this kind comes back, when none is free. */
export function backOn(units: Unit[], rentals: Rental[], kind: KindId) {
  const ends = units.filter((u) => u.kind === kind).flatMap((u) => holder(rentals, u.id) ?? []).map((r) => Math.max(1, r.end + 1));
  return ends.length ? Math.min(...ends) : undefined;
}

export function extend(r: Rental, plan: PlanId, month: number) {
  return { end: Math.max(r.end, 0) + PLANS[plan].days, price: planPrice(month, plan) };
}

/** 0 at the start of a rental, 1 on the day it ends. */
export const spent = (r: Rental) => Math.min(1, Math.max(0, -r.start / Math.max(1, r.end - r.start)));

/* ---------- Duty roster ---------- */

/** Half-days a booking fills: 2n is the day of day n, 2n + 1 its night. Visits fill none. */
function slots(start: number, days: number, shift: Shift) {
  const out: number[] = [];
  for (let d = start; d < start + days; d++) {
    if (shift === '12d' || shift === '24') out.push(d * 2);
    if (shift === '12n' || shift === '24') out.push(d * 2 + 1);
  }
  return out;
}

export interface Clash { why: 'busy' | 'rest' | 'off'; day: number; care?: Care }

/** Same person in two homes, on a day off, or back at work without a half-day's rest. */
export function clash(care: Care[], staff: StaffId, off: readonly number[], start: number, days: number, shift: Shift, ignore?: string): Clash | undefined {
  const want = slots(start, days, shift);
  if (shift !== 'visit') for (let d = start; d < start + days; d++) if (off.includes(d)) return { why: 'off', day: d };
  const theirs = care.filter((c) => c.staff === staff && c.id !== ignore);
  for (const why of ['busy', 'rest'] as const) {
    for (const c of theirs) {
      const has = slots(c.start, c.days, c.shift);
      const hit = want.find((s) => (why === 'busy' ? has.includes(s) : has.includes(s - 1) || has.includes(s + 1)));
      if (hit !== undefined) return { why, day: Math.floor(hit / 2), care: c };
    }
  }
  return undefined;
}

export const onDuty = (care: Care[], staff: StaffId, day: number) => care.find((c) => c.staff === staff && day >= c.start && day < c.start + c.days);

/* ---------- What the owner must look at ---------- */

export type Need =
  | { t: 'trip'; trip: Trip }
  | { t: 'late'; rental: Rental }
  | { t: 'assign'; rental: Rental }
  | { t: 'care'; care: Care }
  | { t: 'order'; order: Order }
  | { t: 'low'; kind: KindId; free: number }
  | { t: 'service'; unit: Unit };

export function needsYou(s: { units: Unit[]; rentals: Rental[]; care: Care[]; orders: Order[]; trips: Trip[] }): Need[] {
  const live = s.trips.filter((t) => t.status === 'finding' || (t.status === 'planned' && !t.vehicle));
  const kinds = [...new Set(s.units.map((u) => u.kind))];
  return [
    ...live.map((trip): Need => ({ t: 'trip', trip })),
    ...s.rentals.filter(isLate).sort((a, b) => a.end - b.end).map((rental): Need => ({ t: 'late', rental })),
    ...s.rentals.filter((r) => r.status === 'new').sort((a, b) => a.start - b.start).map((rental): Need => ({ t: 'assign', rental })),
    ...s.care.filter((c) => !c.staff).map((care): Need => ({ t: 'care', care })),
    ...s.orders.filter((o) => o.status === 'new').map((order): Need => ({ t: 'order', order })),
    ...kinds.map((kind) => ({ kind, free: stock(s.units, s.rentals, kind).free })).filter((k) => k.free <= 1).map((k): Need => ({ t: 'low', ...k })),
    ...s.units.filter((u) => !u.service && u.nextService <= 2).map((unit): Need => ({ t: 'service', unit })),
  ];
}

export const dueThisWeek = (dues: Due[]) => dues.filter((d) => d.paid === undefined && d.day <= 6);
export const sum = (list: { amount: number }[]) => list.reduce((s, d) => s + d.amount, 0);

/* ---------- Naming ---------- */

export const unitName = (kind: KindId, no: number): T2 => [`${MACHINES[kind].tag[0]} no. ${no}`, `${MACHINES[kind].tag[1]} नं. ${no}`];
export const parseUnit = (id: string) => {
  const cut = id.lastIndexOf('-');
  return { kind: id.slice(0, cut) as KindId, no: Number(id.slice(cut + 1)) };
};
export const unitLabel = (id: string): T2 => {
  const { kind, no } = parseUnit(id);
  return unitName(kind, no);
};
