// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { stock } from '../logic/rules';
import { TRIP_SECS, act, rebase, tick, useStore } from './store';

const s = () => useStore.getState();
const mine = (kind: string) => s().rentals.find((r) => r.mine && r.kind === kind && r.status !== 'done')!;

beforeEach(() => act.reset());

describe('one booking, seen by all three', () => {
  it('goes from family to owner to team and back', () => {
    const before = stock(s().units, s().rentals, 'wheelchair');
    const [r] = act.book({ items: [{ kind: 'wheelchair', option: 'standard' }], plan: 'm1', start: 1, at: Date.now(), method: 'cash' });
    expect(s().notes[0]).toMatchObject({ to: 'owner', title: ['New booking', 'नई बुकिंग'] });
    expect(stock(s().units, s().rentals, 'wheelchair')).toEqual(before);

    act.assign(r!.id, 'rakesh', 'wheelchair-4');
    expect(stock(s().units, s().rentals, 'wheelchair').free).toBe(before.free - 1);
    expect(s().notes.some((n) => n.to === 'team' && n.link === `/team/job/${r!.id}`)).toBe(true);

    act.leave(r!.id);
    expect(mine('wheelchair').status).toBe('onway');
    tick(Date.now() + 80_000);
    expect(s().notes[0]!.title[0]).toBe('Rakesh is at your door');

    act.delivered(r!.id);
    expect(mine('wheelchair')).toMatchObject({ status: 'here', start: 0, end: 30, paid: true });
    expect(s().dues.find((d) => d.rental === r!.id)!.paid).toBe(0);
  });

  it('takes a partner machine when the shop owns none', () => {
    const [r] = act.book({ items: [{ kind: 'nebulizer', option: 'home' }], plan: 'd7', start: 0, at: Date.now(), method: 'upi' });
    act.assign(r!.id, 'imran');
    expect(mine('nebulizer').unit).toBe('nebulizer-1');
    expect(stock(s().units, s().rentals, 'nebulizer')).toMatchObject({ total: 1, out: 1 });
  });

  it('extends, and can undo it', () => {
    const { id } = mine('bed');
    act.extend(id, 'm1');
    expect(mine('bed')).toMatchObject({ end: 34, extended: 1 });
    expect(s().notes[0]).toMatchObject({ to: 'owner', title: ['Rental extended', 'किराया बढ़ा'] });
    s().flash!.undo!();
    expect(mine('bed').end).toBe(4);
  });

  it('comes back dirty, and is only free once cleaned', () => {
    const { id, unit } = mine('bed');
    const free = stock(s().units, s().rentals, 'bed').free;
    act.collect(id, Date.now());
    act.back(id);
    expect(stock(s().units, s().rentals, 'bed').free).toBe(free);
    act.ready(unit!);
    expect(stock(s().units, s().rentals, 'bed').free).toBe(free + 1);
  });
});

describe('what the owner does', () => {
  it('extending for a family leaves the rent owed, not paid', () => {
    act.mode('owner');
    const { id, end } = mine('bed');
    const paid = s().dues.filter((d) => d.paid !== undefined).length;
    act.extend(id, 'd7');
    expect(mine('bed').end).toBe(end + 7);
    const due = s().dues.find((d) => d.rental === id && d.paid === undefined)!;
    expect(due.amount).toBe(2100);
    expect(s().dues.filter((d) => d.paid !== undefined)).toHaveLength(paid);
    expect(s().notes[0]!.to).toBe('family');
    act.paid(due.id, 'cash');
    expect(s().dues.find((d) => d.id === due.id)).toMatchObject({ paid: 0, method: 'cash' });
  });

  it('a booking taken on the phone waits for a machine like any other', () => {
    const id = act.phoneBooking({ who: 'R. Tomar', area: 'Sikandra', kind: 'wheelchair', option: 'standard', plan: 'd15', start: 1 });
    expect(s().rentals.find((r) => r.id === id)).toMatchObject({ who: ['R. Tomar', 'R. Tomar'], status: 'new', paid: false, start: 1, end: 16, rent: 480 });
    act.assign(id, 'imran', 'wheelchair-4');
    expect(s().rentals.find((r) => r.id === id)).toMatchObject({ status: 'ready', staff: 'imran', unit: 'wheelchair-4' });
  });

  it('turning somebody off locks only their app', () => {
    act.block('rakesh');
    expect(s().blocked).toEqual(['rakesh']);
    act.block('rakesh');
    expect(s().blocked).toEqual([]);
  });
});

describe('ambulance', () => {
  it('runs from request to hospital by itself, waiting for the patient at the door', () => {
    const { id } = act.ambulance({ van: 'oxygen', from: 'Dayalbagh', to: 'sn', says: [] });
    const at = () => s().trips.find((t) => t.id === id)!;
    expect(at().status).toBe('finding');
    let now = Date.now();
    for (const [step, next] of [['finding', 'assigned'], ['assigned', 'coming'], ['coming', 'arrived']] as const) {
      tick((now += TRIP_SECS[step] * 1000 + 500));
      expect(at().status).toBe(next);
    }
    expect(at().vehicle).toBeTruthy();
    tick(now + 600_000);
    expect(at().status).toBe('arrived');
    act.trip(id, 'riding');
    tick(now + 700_000);
    expect(at().status).toBe('reached');
  });
  it('waits for its day when planned', () => {
    const { id } = act.ambulance({ van: 'transfer', from: 'Dayalbagh', to: 'sr', says: [], day: 2, slot: '9:00 AM' });
    tick(Date.now() + 600_000);
    expect(s().trips.find((t) => t.id === id)!.status).toBe('planned');
  });
});

describe('care', () => {
  it('picks someone free, and leaves it to the owner when nobody is', () => {
    const c = act.bookCare({ service: 'attendant', shift: '12d', start: 0, days: 1, helps: [0] });
    expect(c.staff).toBe('arun');
    const none = act.bookCare({ service: 'nurse', shift: '24', start: 0, days: 6, helps: [] });
    expect(none.staff).toBeUndefined();
    expect(s().notes[0]!.title[0]).toBe('Choose a nurse');
  });
  it('sends the nurse’s note to the family', () => {
    act.careNote('c-1', { mood: 'good', bp: '120/80', text: ['Slept well', 'अच्छी नींद'] });
    expect(s().notes[0]).toMatchObject({ to: 'family', body: ['Slept well', 'अच्छी नींद'] });
  });
});

it('keeps times fresh when the app is opened another day', () => {
  const later = Date.now() + 3 * 86_400_000;
  const moved = rebase(s(), later);
  const [a, b] = [mine('concentrator').at!, moved.rentals.find((r) => r.id === mine('concentrator').id)!.at!];
  expect(b - a).toBe(3 * 86_400_000);
  expect(moved.rentals.map((r) => r.end)).toEqual(s().rentals.map((r) => r.end));
});

it('does nothing automatic when an automation is off', () => {
  act.toggleAuto('reminder');
  const n = s().sent.length;
  act.remind(mine('bed').id);
  expect(s().sent).toHaveLength(n);
});
