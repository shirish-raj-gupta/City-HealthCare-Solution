import { describe, expect, it } from 'vitest';
import { NODES, kmBetween, length, route, smooth, along } from '../data/agra';
import { MACHINES, KINDS } from '../data/catalog';
import { TEAM, seed } from '../data/seed';
import { backOn, carePrice, clash, dueThisWeek, extend, fare, freeUnits, isDueToday, isLate, needsYou, onDuty, planPrice, stock, sum, unitLabel } from './rules';

const s = seed(Date.parse('2026-12-24T10:00:00+05:30'));

describe('money', () => {
  it('prices plans from the month rent', () => {
    expect(planPrice(6000, 'm1')).toBe(6000);
    expect(planPrice(6000, 'd7')).toBe(2100);
    expect(planPrice(4500, 'd15')).toBe(2700);
    expect(planPrice(800, 'd7')).toBe(280);
    expect(planPrice(4500, 'm3')).toBe(12150);
  });
  it('never charges more for a shorter plan', () => {
    for (const k of KINDS) for (const o of MACHINES[k].options) if (o.month) {
      const p = (['d7', 'd15', 'm1', 'm3'] as const).map((x) => planPrice(o.month, x));
      expect(p).toEqual([...p].sort((a, b) => a - b));
    }
  });
  it('keeps the first ten kilometres in the ambulance fare', () => {
    expect(fare('basic', 6)).toBe(1200);
    expect(fare('basic', 10)).toBe(1200);
    expect(fare('icu', 14.2)).toBe(4500 + 5 * 45);
  });
  it('charges care by the day', () => {
    expect(carePrice('nurse', '24', 3)).toBe(6000);
    expect(carePrice('nurse', 'visit', 3)).toBe(0);
  });
  it('has 38,500 rupees due this week from nine families', () => {
    const due = dueThisWeek(s.dues);
    expect([due.length, sum(due)]).toEqual([9, 38500]);
  });
});

describe('the sample shop adds up', () => {
  it('has 46 of 60 machines out, 10 free, 4 in service', () => {
    expect(stock(s.units, s.rentals)).toEqual({ total: 60, out: 46, free: 10, service: 4, today: 5, late: 1 });
  });
  it.each([['bed', 12, 14], ['concentrator', 14, 16], ['bipap', 8, 10], ['wheelchair', 6, 9], ['monitor', 3, 5], ['suction', 3, 6]] as const)('%s: %i of %i out', (k, out, total) => {
    expect(stock(s.units, s.rentals, k)).toMatchObject({ out, total });
  });
  it('has seven new bookings, three of them at night', () => {
    const f = s.rentals.filter((r) => r.fresh);
    expect([f.length, f.filter((r) => r.night).length]).toEqual([7, 3]);
  });
  it('never rents one machine twice', () => {
    const held = s.rentals.filter((r) => r.unit && r.status !== 'done').map((r) => r.unit);
    expect(new Set(held).size).toBe(held.length);
  });
  it('gives no one a clashing duty', () => {
    for (const c of s.care) expect(clash(s.care, c.staff!, TEAM[c.staff!].off, c.start, c.days, c.shift, c.id), c.id).toBeUndefined();
  });
});

describe('stock', () => {
  it('knows late from due today', () => {
    const late = s.rentals.filter(isLate);
    expect(late.map((r) => r.unit)).toEqual(['bipap-3']);
    expect(s.rentals.filter(isDueToday)).toHaveLength(5);
  });
  it('offers the asked option first', () => {
    expect(freeUnits(s.units, s.rentals, 'bipap', 'cpap')[0]!.id).toBe('bipap-9');
    expect(freeUnits(s.units, s.rentals, 'bipap', 'bipap')[0]!.id).toBe('bipap-5');
  });
  it('says when the next one is back', () => {
    expect(backOn(s.units, s.rentals, 'suction')).toBe(1);
    expect(backOn(s.units, s.rentals, 'ventilator')).toBeUndefined();
  });
  it('extends from the last day, or from today when late', () => {
    const [late, bed] = [s.rentals.find((r) => r.unit === 'bipap-3')!, s.rentals.find((r) => r.unit === 'bed-6')!];
    expect(extend(bed, 'm1', 6000)).toEqual({ end: 34, price: 6000 });
    expect(extend(late, 'd7', 5000).end).toBe(7);
  });
  it('names machines the way the shop does', () => expect(unitLabel('bipap-3')).toEqual(['BiPAP no. 3', 'बाईपैप नं. 3']));
});

describe('duty clashes', () => {
  const { off } = TEAM.sunita;
  it('catches two homes at once', () => expect(clash(s.care, 'sunita', off, 1, 1, '12d')).toMatchObject({ why: 'busy', day: 1 }));
  it('catches a day off', () => expect(clash(s.care, 'sunita', off, 3, 1, '12d')).toMatchObject({ why: 'off', day: 3 }));
  it('catches a night straight after a day', () => expect(clash(s.care, 'sunita', off, 2, 1, '12n')).toMatchObject({ why: 'rest' }));
  it('lets free people work', () => {
    expect(clash(s.care, 'arun', TEAM.arun.off, 0, 1, '12d')).toBeUndefined();
    expect(clash(s.care, 'sunita', off, 7, 3, '24')).toBeUndefined();
  });
  it('lets a physio visit many homes in a day', () => expect(clash(s.care, 'rohit', TEAM.rohit.off, 0, 3, 'visit')).toBeUndefined());
  it('fills the roster', () => {
    expect(onDuty(s.care, 'meena', 1)?.id).toBe('c-3');
    expect(onDuty(s.care, 'meena', 2)).toBeUndefined();
  });
});

describe('needs you now', () => {
  it('puts people before machines before chores', () => {
    const order = needsYou({ ...s, trips: [{ ...s.trips[0]!, status: 'finding' }, ...s.trips] }).map((x) => x.t);
    expect(order[0]).toBe('trip');
    expect(order.indexOf('late')).toBeLessThan(order.indexOf('assign'));
    expect(order.indexOf('assign')).toBeLessThan(order.indexOf('low'));
  });
  it('warns about the monitor service two days ahead', () => expect(needsYou(s).some((x) => x.t === 'service' && x.unit.id === 'monitor-4')).toBe(true));
});

describe('map', () => {
  it('finds a road between any two places', () => {
    const all = Object.keys(NODES) as (keyof typeof NODES)[];
    for (const a of all) for (const b of all) if (a !== b) {
      const p = route(a, b);
      expect(p[0]).toBe(NODES[a]);
      expect(p[p.length - 1]).toBe(NODES[b]);
    }
  });
  it('gives sensible distances', () => {
    expect(kmBetween('dayalbagh', 'snmc')).toBeGreaterThan(4);
    expect(kmBetween('dayalbagh', 'snmc')).toBeLessThan(8);
    expect(kmBetween('shop', 'sr')).toBe(1);
  });
  it('drives from one end to the other', () => {
    const p = smooth(route('shop', 'dayalbagh'));
    expect(along(p, 0).at).toEqual(p[0]);
    expect(along(p, 1).at[0]).toBeCloseTo(p[p.length - 1]![0]);
    expect(length(p)).toBeGreaterThan(5);
  });
});
