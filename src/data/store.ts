import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { canNotify, notify } from '../lib/device';
import { atHour, low, rupee } from '../lib/format';
import type { Lang, T2 } from '../lib/i18n';
import { carePrice, clash, extend, fare, freeUnits, isLate, planPrice, stock, unitLabel, unitName } from '../logic/rules';
import { AREAS, HOSPITALS, areaName, kmBetween } from './agra';
import type { Area } from './agra';
import { MACHINES, PLANS, SERVICES, SHIFTS, optionOf } from './catalog';
import type { KindId, PlanId, ServiceId, Shift } from './catalog';
import { CLEANING, NEHA, STAFF, TEAM, VEHICLES, newUnit, placeName, seed } from './seed';
import type { Sent } from './seed';
import type { Care, CareNote, Due, Mode, Msg, Note, Order, Patient, Rental, StaffId, Trip, Unit } from './types';

export interface Choice { kind: KindId; option: string }
export interface Address { area: Area; line: string; floor: number; lift: boolean; phone: string }
export interface Flash { id: number; text: T2; undo?: () => void }

interface State {
  lang: Lang;
  mode: Mode;
  started: boolean;
  /** The day this data was last opened, so clock times can move with the calendar. */
  today: string;
  staff: StaffId;
  units: Unit[];
  rentals: Rental[];
  care: Care[];
  dues: Due[];
  orders: Order[];
  trips: Trip[];
  notes: Note[];
  sent: Sent[];
  patient: Patient;
  autos: Record<string, boolean>;
  prices: Record<string, number>;
  photos: Partial<Record<KindId, string>>;
  address: Address;
  basket: Choice[];
  chats: Record<Mode, Msg[]>;
  aloud: boolean;
  blocked: StaffId[];
  /** Not saved. */
  flash?: Flash;
  headsUp?: Note;
}

const KEY = 'city-care-1';
const DAY = 86_400_000;
const today = (now = Date.now()) => new Date(now - new Date(now).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

const fresh = (): Omit<State, 'lang' | 'started' | 'mode'> => ({
  ...seed(), today: today(), staff: 'rakesh', prices: {}, photos: {}, basket: [], chats: { family: [], team: [], owner: [] }, aloud: false, blocked: [],
  address: { area: 'Dayalbagh', line: 'House 14, Lane 3', floor: 1, lift: false, phone: '' },
});

/** Moves every clock time forward by whole days, so "this evening" is still this evening tomorrow. */
export function rebase<S extends Pick2>(s: S, now: number): S {
  const gap = Math.round((Date.parse(today(now)) - Date.parse(s.today)) / DAY) * DAY;
  if (!gap) return s;
  const on = (t?: number) => (t === undefined ? undefined : t + gap);
  return {
    ...s,
    today: today(now),
    rentals: s.rentals.map((r) => ({ ...r, at: on(r.at), ride: r.ride && { ...r.ride, t0: on(r.ride.t0) } })),
    care: s.care.map((c) => ({ ...c, notes: c.notes.map((n) => ({ ...n, at: n.at + gap })) })),
    trips: s.trips.map((t) => ({ ...t, t0: t.t0 + gap })),
    notes: s.notes.map((n) => ({ ...n, at: n.at + gap })),
    sent: s.sent.map((n) => ({ ...n, at: n.at + gap })),
  };
}
type Pick2 = { [K in 'today' | 'rentals' | 'care' | 'trips' | 'notes' | 'sent']: State[K] };

const box = {
  getItem: (k: string) => localStorage.getItem(k),
  removeItem: (k: string) => localStorage.removeItem(k),
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      // Storage is full of photos. The booking matters more than the picture, so save without pictures.
      localStorage.setItem(k, v.replace(/"data:image\/[^"]+"/g, '""'));
    }
  },
};

export const useStore = create<State>()(
  persist((): State => ({ lang: 'en', mode: 'family', started: false, ...fresh() }), {
    name: KEY,
    version: 1,
    storage: createJSONStorage(() => box),
    partialize: ({ flash: _f, headsUp: _h, ...s }) => s,
    migrate: () => ({ lang: 'en', mode: 'family', started: false, ...fresh() }),
    merge: (saved, now) => ({ ...now, ...(saved ? rebase(saved as State, Date.now()) : {}) }),
  }),
);

/* ---------- Actions ---------- */

const set = useStore.setState;
const get = useStore.getState;
let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

interface Lists { rentals: Rental; care: Care; orders: Order; trips: Trip; units: Unit; dues: Due }
const editor = <K extends keyof Lists>(list: K) => (id: string, change: (x: Lists[K]) => Partial<Lists[K]>) =>
  set((s) => ({ [list]: (s[list] as Lists[K][]).map((x) => (x.id === id ? { ...x, ...change(x) } : x)) }) as unknown as Partial<State>);
const edit = { rentals: editor('rentals'), care: editor('care'), orders: editor('orders'), trips: editor('trips'), units: editor('units'), dues: editor('dues') };

function note(to: Mode, icon: string, title: T2, body: T2, link?: string) {
  const it: Note = { id: uid('n'), to, icon, title, body, link, at: Date.now() };
  const { lang, mode } = get();
  const elsewhere = to !== mode && canNotify();
  set((s) => ({ notes: [it, ...s.notes].slice(0, 60), headsUp: elsewhere ? s.headsUp : it }));
  if (elsewhere) notify(title[lang === 'hi' ? 1 : 0], body[lang === 'hi' ? 1 : 0], { mode: to, link });
}

/** Something the shop's automations would have sent by WhatsApp. Kept in a list the owner can read. */
function auto(id: string, to: T2, text: T2) {
  if (get().autos[id]) set((s) => ({ sent: [{ id: uid('s'), auto: id, to, text, at: Date.now() }, ...s.sent].slice(0, 40) }));
}

export const say = (text: T2, undo?: () => void) => set({ flash: { id: Date.now(), text, undo } });
export const monthPrice = (s: Pick<State, 'prices'>, kind: KindId, option: string) => s.prices[`${kind}:${option}`] ?? optionOf(kind, option).month;
export const quote = (s: Pick<State, 'prices'>, items: Choice[], plan: PlanId) => {
  const rent = items.reduce((t, i) => t + planPrice(monthPrice(s, i.kind, i.option), plan), 0);
  const deposit = items.reduce((t, i) => t + optionOf(i.kind, i.option).deposit, 0);
  return { rent, deposit, total: rent + deposit };
};
const optName = (r: Choice): T2 => {
  const [m, o] = [MACHINES[r.kind], optionOf(r.kind, r.option)];
  return o.full ?? (m.options.length > 1 ? [`${m.name[0]}, ${low(o.short[0])}`, `${m.name[1]}, ${o.short[1]}`] : m.name);
};
export const itemName = optName;
/** The machine without its option: "Wheelchair", "BiPAP machine". */
export const bareName = (r: Choice): T2 => optionOf(r.kind, r.option).full ?? MACHINES[r.kind].name;
export const lastDay = (r: Rental, lang: Lang) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' }).format(Date.now() + r.end * DAY);

export const act = {
  lang: (lang: Lang) => set({ lang }),
  mode: (mode: Mode) => set({ mode, headsUp: undefined }),
  start: () => set({ started: true }),
  reset: () => set({ ...fresh(), mode: 'family', headsUp: undefined, flash: undefined }),
  as: (staff: StaffId) => set({ staff }),
  aloud: () => set((s) => ({ aloud: !s.aloud })),
  basket: (basket: Choice[]) => set({ basket }),
  address: (a: Partial<Address>) => set((s) => ({ address: { ...s.address, ...a } })),
  patient: (p: Partial<Patient>) => set((s) => ({ patient: { ...s.patient, ...p } })),
  toggleAuto: (id: string) => set((s) => ({ autos: { ...s.autos, [id]: !s.autos[id] } })),
  block: (id: StaffId) => set((s) => ({ blocked: s.blocked.includes(id) ? s.blocked.filter((b) => b !== id) : [...s.blocked, id] })),
  chat: (mode: Mode, m: Omit<Msg, 'id' | 'at'>) => set((s) => ({ chats: { ...s.chats, [mode]: [...s.chats[mode], { ...m, id: uid('m'), at: Date.now() }].slice(-60) } })),
  clearChat: (mode: Mode) => set((s) => ({ chats: { ...s.chats, [mode]: [] } })),
  read: (to: Mode) => set((s) => ({ notes: s.notes.map((x) => (x.to === to ? { ...x, read: true } : x)) })),
  dismiss: () => set({ headsUp: undefined }),
  quiet: () => set({ flash: undefined }),

  /* Rentals */

  book({ items, plan, start, at, method, sign }: { items: Choice[]; plan: PlanId; start: number; at: number; method: 'upi' | 'cash'; sign?: string }) {
    const s = get();
    const made = items.map(({ kind, option }): Rental => ({
      id: uid('r'), kind, option, who: NEHA, area: s.address.area, address: s.address.line, mine: true, plan, start, end: start + PLANS[plan].days,
      rent: planPrice(monthPrice(s, kind, option), plan), deposit: optionOf(kind, option).deposit, paid: method === 'upi', method, status: 'new', at, fresh: true, proof: { sign },
    }));
    const bills = made.map((r): Due => ({ id: uid('d'), who: NEHA, what: [`${optName(r)[0]}, ${PLANS[plan].name[0]}`, `${optName(r)[1]}, ${PLANS[plan].name[1]}`], amount: r.rent, day: start, paid: r.paid ? 0 : undefined, method, mine: true, rental: r.id }));
    set({ rentals: [...made, ...s.rentals], dues: [...bills, ...s.dues], basket: [] });
    const what: T2 = made.length > 1 ? [`${made.length} machines`, `${made.length} मशीनें`] : optName(made[0]!);
    note('owner', 'calendar', ['New booking', 'नई बुकिंग'], [`${NEHA[0]}, ${s.address.area}: ${what[0]}.`, `${NEHA[1]}, ${AREAS[s.address.area][1]}: ${what[1]}।`], `/owner/rentals/${made[0]!.id}`);
    auto('papers', NEHA, [`Your agreement for ${low(what[0])} is signed.`, `${what[1]} का समझौता साइन हो गया।`]);
    return made;
  },

  /** The owner writes down a booking that came by phone or at the counter. Rent is paid at the door. */
  phoneBooking({ who, area, kind, option, plan, start }: { who: string; area: Area; kind: KindId; option: string; plan: PlanId; start: number }) {
    const rent = planPrice(monthPrice(get(), kind, option), plan);
    const now = new Date();
    const at = start ? atHour(start, 11) : now.setMinutes(now.getMinutes() + 90, 0, 0);
    const r: Rental = { id: uid('r'), kind, option, who: [who, who], area, plan, start, end: start + PLANS[plan].days, rent, deposit: optionOf(kind, option).deposit, paid: false, status: 'new', at, fresh: true, proof: {} };
    const d: Due = { id: uid('d'), who: r.who, what: [`${optName(r)[0]}, ${PLANS[plan].name[0]}`, `${optName(r)[1]}, ${PLANS[plan].name[1]}`], amount: rent, day: start, rental: r.id };
    set((s) => ({ rentals: [r, ...s.rentals], dues: [d, ...s.dues] }));
    say([`Booking saved for ${who}`, `${who} की बुकिंग सेव हुई`]);
    return r.id;
  },

  /** Before the shop has given the job to anyone. */
  cancel(id: string) {
    const before = { rentals: get().rentals, dues: get().dues };
    const r = before.rentals.find((x) => x.id === id)!;
    set((s) => ({ rentals: s.rentals.filter((x) => x.id !== id), dues: s.dues.filter((d) => d.rental !== id) }));
    if (r.mine) note('owner', 'undo', ['Booking cancelled', 'बुकिंग रद्द'], [`${r.who[0]} cancelled ${low(MACHINES[r.kind].name[0])}.`, `${r.who[1]} ने ${MACHINES[r.kind].name[1]} रद्द की।`], '/owner/rentals');
    say(['Booking cancelled', 'बुकिंग रद्द हो गई'], () => set(before));
  },

  assign(id: string, staff: StaffId, unit?: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    let u = unit;
    if (!u) {
      // Nothing of our own is free: a partner's machine joins the list as the next number.
      const no = Math.max(0, ...get().units.filter((x) => x.kind === r.kind).map((x) => x.no)) + 1;
      const made = { ...newUnit(r.kind, no, r.option), log: [{ day: 0, text: ['Taken from a partner shop', 'पार्टनर दुकान से ली'] as T2 }] };
      set((s) => ({ units: [...s.units, made] }));
      u = made.id;
    }
    const name = TEAM[staff].name;
    edit.rentals(id, () => ({ unit: u, staff, status: 'ready' }));
    note('team', 'truck', [`New job for ${name[0]}`, `${name[1]}, नया काम`], [`${unitLabel(u)[0]} to ${r.who[0]}, ${r.area}.`, `${unitLabel(u)[1]}, ${r.who[1]}, ${AREAS[r.area][1]}।`], `/team/job/${id}`);
    if (r.mine) note('family', 'check', ['Booking confirmed', 'बुकिंग पक्की'], [`${name[0]} will bring ${low(MACHINES[r.kind].name[0])}.`, `${name[1]} ${MACHINES[r.kind].name[1]} लाएँगे।`], `/rentals/${id}`);
    const left = stock(get().units, get().rentals, r.kind).free;
    if (left <= 1) auto('stock', ['You', 'आप'], [`${MACHINES[r.kind].name[0]}: ${left} left in the shop.`, `${MACHINES[r.kind].name[1]}: दुकान में ${left} बची।`]);
  },

  leave(id: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    const name = TEAM[r.staff ?? 'rakesh'].name;
    if (r.status === 'pickup') return edit.rentals(id, () => ({ ride: { p0: 0, t0: Date.now(), secs: 40 } }));
    edit.rentals(id, () => ({ status: 'onway', ride: { p0: 0, t0: Date.now(), secs: 75 } }));
    auto('informed', r.who, [`${name[0]} has left with your ${low(MACHINES[r.kind].name[0])}.`, `${name[1]} आपकी ${MACHINES[r.kind].name[1]} लेकर निकल चुके हैं।`]);
    if (r.mine) note('family', 'truck', [`${name[0]} is on the way`, `${name[1]} रास्ते में हैं`], [`Bringing your ${low(MACHINES[r.kind].name[0])}. Tap to see the van.`, `आपकी ${MACHINES[r.kind].name[1]} ला रहे हैं। वैन देखने के लिए छुएँ।`], `/track/${id}`);
  },

  /** The van stops at the door, by itself or because the crew says so. */
  arrive(id: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    edit.rentals(id, () => ({ ride: { ...r.ride!, p0: 1, t0: undefined } }));
    if (r.status !== 'onway') return;
    const name = TEAM[r.staff ?? 'rakesh'].name;
    if (r.mine) note('family', 'door', [`${name[0]} is at your door`, `${name[1]} दरवाज़े पर हैं`], ['Open the door and check the machine together.', 'दरवाज़ा खोलें और मशीन उनके साथ जाँच लें।'], `/track/${id}`);
    auto('informed', r.who, [`${name[0]} is at your door.`, `${name[1]} दरवाज़े पर हैं।`]);
  },

  /** Starts the van's clock the first time someone looks at the map. */
  watch: (id: string) => edit.rentals(id, (r) => (r.ride && !r.ride.t0 && r.ride.p0 < 1 ? { ride: { ...r.ride, t0: Date.now() } } : {})),

  proof: (id: string, p: Rental['proof']) => edit.rentals(id, (r) => ({ proof: { ...r.proof, ...p } })),

  delivered(id: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    edit.rentals(id, () => ({ status: 'here', start: 0, end: PLANS[r.plan].days, ride: undefined, paid: true }));
    set((s) => ({ dues: s.dues.map((d) => (d.rental === id && d.paid === undefined ? { ...d, paid: 0 } : d)) }));
    if (r.unit) edit.units(r.unit, (u) => ({ used: u.used + 1, log: [{ day: 0, text: [`Delivered to ${r.who[0]}, ${r.area}`, `${r.who[1]}, ${AREAS[r.area][1]} को पहुँचाई`] as T2 }, ...u.log] }));
    if (r.mine) note('family', 'check', [`${MACHINES[r.kind].tag[0]} is in the room`, `${MACHINES[r.kind].tag[1]} कमरे में है`], [`Yours until ${lastDay({ ...r, end: PLANS[r.plan].days }, 'en')}.`, `${lastDay({ ...r, end: PLANS[r.plan].days }, 'hi')} तक आपके पास।`], `/rentals/${id}`);
    note('owner', 'check', ['Delivered', 'पहुँच गई'], [`${r.unit ? unitLabel(r.unit)[0] : MACHINES[r.kind].name[0]} is with ${r.who[0]}.`, `${r.unit ? unitLabel(r.unit)[1] : MACHINES[r.kind].name[1]} ${r.who[1]} के पास है।`], r.unit && `/owner/unit/${r.unit}`);
  },

  extend(id: string, plan: PlanId) {
    const r = get().rentals.find((x) => x.id === id)!;
    const before = { rentals: get().rentals, dues: get().dues };
    const { end, price } = extend(r, plan, monthPrice(get(), r.kind, r.option));
    // A family pays in the app as it extends. When the owner does it on the phone, the rent is still to come.
    const paid = get().mode === 'family';
    edit.rentals(id, () => ({ end, plan, rent: price, paid, status: 'here', at: undefined, staff: undefined, reminded: undefined, extended: (r.extended ?? 0) + 1 }));
    const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
    set((s) => ({ dues: [{ id: uid('d'), who: r.who, what: [`${name[0]}, ${PLANS[plan].name[0]} more`, `${name[1]}, ${PLANS[plan].name[1]} और`], amount: price, day: 0, paid: paid ? 0 : undefined, method: paid ? 'upi' : undefined, mine: r.mine, rental: id }, ...s.dues.filter((d) => !(d.rental === id && d.paid === undefined && d.day < 0))] }));
    if (!paid && r.mine) note('family', 'calendar', ['Kept for longer', 'और दिन के लिए रखी'], [`${name[0]} is yours for ${PLANS[plan].name[0]} more. ${rupee(price)} to pay.`, `${name[1]} ${PLANS[plan].name[1]} और आपके पास। ${rupee(price)} देने हैं।`], `/rentals/${id}`);
    if (paid && r.mine) note('owner', 'calendar', ['Rental extended', 'किराया बढ़ा'], [`${NEHA[0]} keeps ${name[0]} for ${PLANS[plan].name[0]} more. ${rupee(price)} paid.`, `${NEHA[1]} ने ${name[1]} ${PLANS[plan].name[1]} और रखा। ${rupee(price)} मिले।`], `/owner/rentals/${id}`);
    say([`Extended by ${PLANS[plan].name[0]}`, `${PLANS[plan].name[1]} बढ़ा दिया`], () => set(before));
  },

  /** Family asks for a pickup, or the owner plans one. */
  collect(id: string, at: number, staff: StaffId = 'rakesh') {
    const r = get().rentals.find((x) => x.id === id)!;
    const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
    edit.rentals(id, () => ({ status: 'pickup', at, staff, ride: undefined, proof: {} }));
    if (get().mode === 'family') note('owner', 'undo', ['Return requested', 'वापसी का अनुरोध'], [`${r.who[0]} is returning ${name[0]}. ${TEAM[staff].name[0]} will collect it.`, `${r.who[1]} ${name[1]} लौटा रहे हैं। ${TEAM[staff].name[1]} लेने जाएँगे।`], `/owner/rentals/${id}`);
    else note('team', 'undo', [`Pickup for ${TEAM[staff].name[0]}`, `${TEAM[staff].name[1]}, पिकअप`], [`${name[0]} from ${r.who[0]}, ${r.area}.`, `${name[1]}, ${r.who[1]}, ${AREAS[r.area][1]} से।`], `/team/job/${id}`);
  },

  back(id: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    edit.rentals(id, () => ({ status: 'done', end: Math.min(r.end, 0), paid: true, ride: undefined }));
    set((s) => ({ dues: s.dues.map((d) => (d.rental === id && d.paid === undefined ? { ...d, paid: 0, method: 'cash' as const } : d)) }));
    if (r.unit) edit.units(r.unit, (u) => ({ checks: [], service: CLEANING, log: [{ day: 0, text: [`Came back from ${r.who[0]}`, `${r.who[1]} से वापस आई`] as T2 }, ...u.log] }));
    auto('review', r.who, ['Thank you. Would you leave us a Google review?', 'धन्यवाद। क्या आप गूगल पर रिव्यू देंगे?']);
    if (r.unit) auto('again', ['Rakesh', 'राकेश'], [`Clean ${unitLabel(r.unit)[0]} for the next patient.`, `${unitLabel(r.unit)[1]} अगले मरीज़ के लिए साफ़ करें।`]);
    if (r.mine) note('family', 'pay', ['Deposit coming back', 'जमा राशि वापस आ रही है'], [`${rupee(r.deposit)} for ${low(MACHINES[r.kind].name[0])}.`, `${MACHINES[r.kind].name[1]} के ${rupee(r.deposit)}।`], `/rentals/${id}`);
    note('owner', 'undo', ['Machine is back', 'मशीन वापस आ गई'], [`${r.unit ? unitLabel(r.unit)[0] : MACHINES[r.kind].name[0]} needs cleaning.`, `${r.unit ? unitLabel(r.unit)[1] : MACHINES[r.kind].name[1]} की सफ़ाई बाकी है।`], r.unit && `/owner/unit/${r.unit}`);
  },

  remind(id: string) {
    const r = get().rentals.find((x) => x.id === id)!;
    const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
    edit.rentals(id, () => ({ reminded: Date.now() }));
    auto('reminder', r.who, isLate(r) ? [`${name[0]} was due back ${-r.end} days ago. Return or extend?`, `${name[1]} ${-r.end} दिन पहले लौटानी थी। वापस या बढ़ाएँ?`] : [`${name[0]} ends in ${r.end} days. Return or extend?`, `${name[1]} के ${r.end} दिन बचे हैं। वापस या बढ़ाएँ?`]);
    if (r.mine) note('family', 'bell', [`${MACHINES[r.kind].tag[0]}: ${r.end} days left`, `${MACHINES[r.kind].tag[1]}: ${r.end} दिन बचे`], ['Return it, or keep it longer?', 'वापस करेंगे या और रखेंगे?'], `/rentals/${id}`);
    say([`Reminder sent to ${r.who[0]}`, `${r.who[1]} को याद दिलाया`]);
  },

  /** The family says something is wrong with a machine. */
  trouble(id: string, what: T2) {
    const r = get().rentals.find((x) => x.id === id)!;
    const name = r.unit ? unitLabel(r.unit) : MACHINES[r.kind].name;
    if (r.unit) edit.units(r.unit, (u) => ({ log: [{ day: 0, text: [`Family says: ${low(what[0])}`, `परिवार ने बताया: ${what[1]}`] as T2 }, ...u.log] }));
    note('owner', 'warn', [`Problem with ${name[0]}`, `${name[1]} में दिक़्क़त`], [`${r.who[0]}, ${r.area}: ${low(what[0])}.`, `${r.who[1]}, ${AREAS[r.area][1]}: ${what[1]}।`], r.unit ? `/owner/unit/${r.unit}` : `/owner/rentals/${id}`);
    say(['The shop has your message', 'दुकान को बता दिया']);
  },

  /* Machines */

  check: (id: string, item: string) => edit.units(id, (u) => ({ checks: u.checks.includes(item) ? u.checks.filter((c) => c !== item) : [...u.checks, item] })),
  ready(id: string, serviced?: boolean) {
    edit.units(id, (u) => ({
      service: undefined, cleaned: 0, checks: [], nextService: serviced ? 90 : u.nextService,
      log: [{ day: 0, text: (serviced ? [`Service done: ${low(u.serviceWork[0])}`, `सर्विस हुई: ${u.serviceWork[1]}`] : ['Cleaned, sanitised and packed', 'साफ़, सैनिटाइज़ और पैक किया']) as T2 }, ...u.log],
    }));
    say([`${unitLabel(id)[0]} is ready to rent`, `${unitLabel(id)[1]} किराए के लिए तैयार`]);
  },
  toService: (id: string) => {
    edit.units(id, (u) => ({ service: u.serviceWork }));
    say([`${unitLabel(id)[0]} sent for service`, `${unitLabel(id)[1]} सर्विस में भेजी`]);
  },
  addUnit(kind: KindId, option: string) {
    const no = Math.max(0, ...get().units.filter((u) => u.kind === kind).map((u) => u.no)) + 1;
    set((s) => ({ units: [...s.units, newUnit(kind, no, option)] }));
    say([`${unitName(kind, no)[0]} added`, `${unitName(kind, no)[1]} जोड़ी`]);
    return `${kind}-${no}`;
  },
  price: (kind: KindId, option: string, month: number) => set((s) => ({ prices: { ...s.prices, [`${kind}:${option}`]: month } })),
  photo: (kind: KindId, data?: string) => set((s) => ({ photos: { ...s.photos, [kind]: data } })),

  /* Money */

  paid(id: string, method: 'upi' | 'cash') {
    const before = { dues: get().dues, rentals: get().rentals };
    const d = get().dues.find((x) => x.id === id)!;
    edit.dues(id, () => ({ paid: 0, method }));
    if (d.rental) edit.rentals(d.rental, () => ({ paid: true }));
    say([`${rupee(d.amount)} received from ${d.who[0]}`, `${d.who[1]} से ${rupee(d.amount)} मिले`], () => set(before));
  },

  /* Care */

  bookCare({ service, shift, start, days, helps }: { service: ServiceId; shift: Shift; start: number; days: number; helps: number[] }) {
    const s = get();
    const staff = STAFF.find((id) => TEAM[id].role === SERVICES[service].role && !s.blocked.includes(id) && !clash(s.care, id, TEAM[id].off, start, days, shift));
    const c: Care = { id: uid('c'), service, shift, start, days, staff, who: NEHA, area: s.address.area, mine: true, price: carePrice(service, shift, days), helps, notes: [] };
    set({ care: [c, ...s.care], dues: [{ id: uid('d'), who: NEHA, what: [`${SERVICES[service].name[0]}, ${days} ${days === 1 ? 'day' : 'days'}`, `${SERVICES[service].name[1]}, ${days} दिन`], amount: c.price, day: start, paid: 0, method: 'upi', mine: true }, ...s.dues] });
    note('owner', 'heart', staff ? ['Care booked', 'देखभाल बुक हुई'] : ['Choose a nurse', 'नर्स चुनें'], [`${NEHA[0]}: ${low(SERVICES[service].name[0])}, ${low(SHIFTS[shift].name[0])}.`, `${NEHA[1]}: ${SERVICES[service].name[1]}, ${SHIFTS[shift].name[1]}।`], '/owner/roster');
    if (staff) auto('shift', TEAM[staff].name, [`${NEHA[0]}, ${s.address.area}: ${low(SHIFTS[shift].name[0])}.`, `${NEHA[1]}, ${AREAS[s.address.area][1]}: ${SHIFTS[shift].name[1]}।`]);
    return c;
  },
  sendCare(id: string, staff: StaffId) {
    const c = get().care.find((x) => x.id === id)!;
    edit.care(id, () => ({ staff }));
    auto('shift', TEAM[staff].name, [`${c.who[0]}, ${c.area}: ${low(SHIFTS[c.shift].name[0])}.`, `${c.who[1]}, ${AREAS[c.area][1]}: ${SHIFTS[c.shift].name[1]}।`]);
    if (c.mine) note('family', 'heart', [`${TEAM[staff].name[0]} is coming`, `${TEAM[staff].name[1]} का आना तय`], [`${SERVICES[c.service].name[0]}, ${SHIFTS[c.shift].time[0]}.`, `${SERVICES[c.service].name[1]}, ${SHIFTS[c.shift].time[1]}।`], '/care');
    say([`${TEAM[staff].name[0]} goes to ${c.who[0]}`, `${TEAM[staff].name[1]}, ${c.who[1]} के यहाँ`]);
  },
  clockIn: (id: string) => edit.care(id, (c) => ({ checkedIn: c.checkedIn ? undefined : Date.now() })),
  careNote(id: string, x: Omit<CareNote, 'at'>) {
    const c = get().care.find((y) => y.id === id)!;
    edit.care(id, () => ({ notes: [{ ...x, at: Date.now() }, ...c.notes] }));
    if (c.mine && c.staff) note('family', 'notes', [`${TEAM[c.staff].name[0]} wrote a note`, `${TEAM[c.staff].name[1]} ने नोट लिखा`], x.text[0] ? x.text : ['Readings updated.', 'रीडिंग लिखी गई।'], '/care');
    say(['Note sent to the family', 'नोट परिवार को भेज दिया']);
  },

  /* Medicines, tests, refills */

  order(o: Omit<Order, 'id' | 'who' | 'area' | 'mine' | 'status'>) {
    const s = get();
    const made: Order = { ...o, id: uid('o'), who: NEHA, area: s.address.area, mine: true, status: 'new' };
    set({ orders: [made, ...s.orders] });
    const what: Record<Order['type'], T2> = { medicines: ['Medicine order', 'दवा का ऑर्डर'], sample: ['Blood sample visit', 'सैंपल लेने जाना है'], refill: ['Oxygen refill', 'ऑक्सीजन रिफिल'] };
    note('owner', o.type === 'refill' ? 'wind' : o.type === 'sample' ? 'test' : 'pill', what[o.type], [`${NEHA[0]}, ${s.address.area}. ${o.slot[0]}.`, `${NEHA[1]}, ${AREAS[s.address.area][1]}। ${o.slot[1]}।`], '/owner/dispatch');
    return made;
  },
  giveOrder(id: string, staff: StaffId) {
    const o = get().orders.find((x) => x.id === id)!;
    edit.orders(id, () => ({ status: 'ready', staff }));
    if (o.mine) note('family', 'check', ['Order confirmed', 'ऑर्डर पक्का'], [`${TEAM[staff].name[0]} is coming, ${o.slot[0]}.`, `${TEAM[staff].name[1]} का आना तय है, ${o.slot[1]}।`], '/medicines');
    say([`Given to ${TEAM[staff].name[0]}`, `${TEAM[staff].name[1]} को दिया`]);
  },
  orderDone(id: string) {
    const o = get().orders.find((x) => x.id === id)!;
    edit.orders(id, () => ({ status: 'done' }));
    if (o.mine) note('family', 'check', ['Done', 'हो गया'], o.lines[0] ?? ['Your order', 'आपका ऑर्डर'], '/medicines');
  },

  /* Ambulance */

  ambulance(t: Pick<Trip, 'van' | 'to' | 'says' | 'floor' | 'lift' | 'day' | 'slot' | 'hour'> & { from: Area; address?: string }) {
    const km = t.to === 'home' ? kmBetween('snmc', AREAS[t.from][2]) : kmBetween(AREAS[t.from][2], HOSPITALS[t.to].node);
    const planned = t.day !== undefined;
    const made: Trip = { ...t, id: uid('t'), who: NEHA, mine: true, status: planned ? 'planned' : 'finding', t0: Date.now(), km, fare: fare(t.van, km) };
    set((s) => ({ trips: [made, ...s.trips] }));
    note('owner', 'ambulance', planned ? ['Planned trip', 'तय यात्रा'] : ['Ambulance needed now', 'एम्बुलेंस अभी चाहिए'], [`${NEHA[0]}, ${t.from} to ${placeName(t.to)[0]}.`, `${NEHA[1]}, ${areaName(t.from)[1]} से ${placeName(t.to)[1]}।`], '/owner/dispatch');
    return made;
  },
  sendVan(id: string, vehicle?: string) {
    const t = get().trips.find((x) => x.id === id)!;
    const busy = new Set(get().trips.filter((x) => ['assigned', 'coming', 'arrived', 'riding'].includes(x.status)).map((x) => x.vehicle));
    const v = VEHICLES.find((x) => x.id === vehicle) ?? VEHICLES.find((x) => x.types.includes(t.van) && !busy.has(x.id)) ?? VEHICLES[2]!;
    edit.trips(id, () => ({ vehicle: v.id, status: t.status === 'planned' ? 'planned' : 'assigned', t0: Date.now() }));
    note('team', 'ambulance', [`Trip for ${TEAM[v.driver].name[0]}`, `${TEAM[v.driver].name[1]}, नई यात्रा`], [`${t.who[0]}, ${t.from} to ${placeName(t.to)[0]}.`, `${t.who[1]}, ${areaName(t.from)[1]} से ${placeName(t.to)[1]}।`], `/team/trip/${id}`);
  },
  trip(id: string, status: Trip['status']) {
    const t = get().trips.find((x) => x.id === id)!;
    edit.trips(id, () => ({ status, t0: Date.now() }));
    if (t.mine && status === 'arrived') note('family', 'ambulance', ['The ambulance is at your door', 'एम्बुलेंस दरवाज़े पर है'], ['Bring the patient’s papers and phone.', 'मरीज़ के काग़ज़ और फ़ोन साथ लें।'], `/ambulance/${id}`);
    if (status === 'reached') note('owner', 'check', ['Trip finished', 'यात्रा पूरी'], [`${t.who[0]} reached ${placeName(t.to)[0]}. ${rupee(t.fare)}.`, `${t.who[1]} ${placeName(t.to)[1]} पहुँचे। ${rupee(t.fare)}।`], '/owner/dispatch');
  },
  rate: (id: string, rated: number) => edit.trips(id, () => ({ rated })),
};

/* ---------- The clock that moves vans ---------- */

/** Demo speed: an ambulance ride that takes minutes in Agra takes under a minute here. */
export const TRIP_SECS = { finding: 5, assigned: 4, coming: 55, riding: 45 } as const;

export const rideAt = (r: NonNullable<Rental['ride']>, now = Date.now()) => (r.t0 ? Math.min(1, r.p0 + (now - r.t0) / 1000 / r.secs) : r.p0);
export const tripAt = (t: Trip, now = Date.now()) => (t.status in TRIP_SECS ? Math.min(1, (now - t.t0) / 1000 / TRIP_SECS[t.status as keyof typeof TRIP_SECS]) : 1);

export function tick(now = Date.now()) {
  for (const t of get().trips) {
    if (!(t.status in TRIP_SECS) || tripAt(t, now) < 1) continue;
    if (t.status === 'finding') act.sendVan(t.id);
    else if (t.status === 'assigned') act.trip(t.id, 'coming');
    else if (t.status === 'coming') act.trip(t.id, 'arrived');
    else if (t.status === 'riding') act.trip(t.id, 'reached');
  }
  for (const r of get().rentals) {
    if (r.ride?.t0 && rideAt(r.ride, now) >= 1) act.arrive(r.id);
  }
}

export const mine = (s: State) => s.rentals.filter((r) => r.mine);
export { freeUnits };
export type { State };
