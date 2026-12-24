// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { act, useStore } from '../data/store';
import { clock } from '../lib/format';
import { jobs } from './jobs';

const s = () => useStore.getState();
beforeEach(() => act.reset());

describe('the crew’s stops', () => {
  it('puts what is moving first, then goes by time', () => {
    const all = jobs(s());
    const moving = all.filter((j) => j.live).length;
    expect(moving).toBeGreaterThan(0);
    expect(all.slice(0, moving).every((j) => j.live)).toBe(true);
    const later = all.slice(moving).map((j) => j.at);
    expect(later).toEqual([...later].sort((a, b) => a - b));
  });

  it('shows each person only their own', () => {
    for (const id of ['rakesh', 'imran', 'suresh'] as const) expect(jobs(s(), id).every((j) => j.staff === id)).toBe(true);
    const n = jobs(s(), 'suresh').length;
    const waiting = s().rentals.find((r) => r.status === 'new')!;
    expect(jobs(s()).some((j) => j.id === waiting.id)).toBe(false);
    act.assign(waiting.id, 'suresh');
    expect(jobs(s(), 'suresh')).toHaveLength(n + 1);
  });

  it('drops a trip once it is finished or cancelled', () => {
    const trip = jobs(s()).find((j) => j.t === 'trip')!;
    act.trip(trip.id, 'cancelled');
    expect(jobs(s()).some((j) => j.id === trip.id)).toBe(false);
  });
});

it('tells the time the way people say it', () => {
  const at = (h: number, m = 0) => new Date(2026, 0, 5, h, m).getTime();
  expect(clock(at(18, 15))).toBe('6:15\u00a0PM');
  expect([clock(at(9), 'hi'), clock(at(12, 30), 'hi'), clock(at(18, 15), 'hi'), clock(at(20), 'hi'), clock(at(2), 'hi')]).toEqual(['सुबह\u00a09:00', 'दोपहर\u00a012:30', 'शाम\u00a06:15', 'रात\u00a08:00', 'रात\u00a02:00']);
});
