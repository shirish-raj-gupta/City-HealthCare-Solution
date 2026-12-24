import type { T2 } from '../lib/i18n';
import { planPrice } from '../logic/rules';
import type { Area } from './agra';
import { AREAS, HOSPITALS } from './agra';
import { MACHINES, PLANS, optionOf } from './catalog';
import type { KindId, PlanId, VanType } from './catalog';
import type { Care, Due, Note, Order, Patient, Rental, StaffId, Trip, Unit } from './types';

/* Sample shop. Every person, price and count below is made up for the demo. */

export const TEAM: Record<StaffId, { name: T2; job: T2; role: 'delivery' | 'driver' | 'nurse' | 'attendant' | 'physio'; off: readonly number[] }> = {
  rakesh: { name: ['Rakesh', 'राकेश'], job: ['Delivery', 'डिलीवरी'], role: 'delivery', off: [] },
  imran: { name: ['Imran', 'इमरान'], job: ['Delivery and ambulance', 'डिलीवरी और एम्बुलेंस'], role: 'driver', off: [] },
  suresh: { name: ['Suresh', 'सुरेश'], job: ['Ambulance driver', 'एम्बुलेंस ड्राइवर'], role: 'driver', off: [] },
  sunita: { name: ['Sunita', 'सुनीता'], job: ['Critical care nurse', 'क्रिटिकल केयर नर्स'], role: 'nurse', off: [3] },
  meena: { name: ['Meena', 'मीना'], job: ['Critical care nurse', 'क्रिटिकल केयर नर्स'], role: 'nurse', off: [2, 5] },
  arun: { name: ['Arun', 'अरुण'], job: ['Attendant', 'अटेंडेंट'], role: 'attendant', off: [] },
  kavita: { name: ['Kavita', 'कविता'], job: ['Attendant', 'अटेंडेंट'], role: 'attendant', off: [1, 4] },
  rohit: { name: ['Rohit', 'रोहित'], job: ['Physiotherapist', 'फ़िज़ियोथेरेपिस्ट'], role: 'physio', off: [6] },
};
export const STAFF = Object.keys(TEAM) as StaffId[];

export interface Vehicle { id: string; name: T2; plate: string; types: VanType[]; driver: StaffId; partner?: true }
export const VEHICLES: Vehicle[] = [
  { id: 'v1', name: ['Van 1', 'वैन 1'], plate: 'UP80 DEMO 1', types: ['basic', 'oxygen', 'transfer'], driver: 'imran' },
  { id: 'v2', name: ['Van 2, ICU', 'वैन 2, आईसीयू'], plate: 'UP80 DEMO 2', types: ['icu', 'oxygen'], driver: 'suresh' },
  { id: 'v3', name: ['Partner van', 'पार्टनर वैन'], plate: 'UP80 DEMO 3', types: ['basic', 'transfer'], driver: 'imran', partner: true },
];

export const NEHA: T2 = ['Neha Verma', 'नेहा वर्मा'];

const PEOPLE: T2[] = [
  ['M. Agarwal', 'एम. अग्रवाल'], ['V. Sharma', 'वी. शर्मा'], ['K. Jain', 'के. जैन'], ['D. Chauhan', 'डी. चौहान'], ['N. Tiwari', 'एन. तिवारी'], ['L. Bansal', 'एल. बंसल'],
  ['R. Kushwaha', 'आर. कुशवाहा'], ['Saxena family', 'सक्सेना परिवार'], ['T. Rathore', 'टी. राठौर'], ['B. Dixit', 'बी. दीक्षित'], ['H. Goyal', 'एच. गोयल'], ['J. Thomas', 'जे. थॉमस'],
  ['I. Qureshi', 'आई. कुरैशी'], ['G. Pathak', 'जी. पाठक'], ['Mathur family', 'माथुर परिवार'], ['C. Lal', 'सी. लाल'], ['O. Prakash', 'ओ. प्रकाश'], ['U. Devi', 'यू. देवी'], ['W. Ansari', 'डब्ल्यू. अंसारी'],
];
const who = (i: number) => PEOPLE[i % PEOPLE.length]!;
const AREA = Object.keys(AREAS) as Area[];

/** Every machine that comes back waits in this state until the crew ticks its list. */
export const CLEANING: T2 = ['Cleaning before the next patient', 'अगले मरीज़ से पहले सफ़ाई'];

/* Fleet: how many, how many carry the second option, and which are away for service. */
const FLEET: Partial<Record<KindId, { n: number; second: number; free: number[]; service?: [no: number, T2] }>> = {
  bed: { n: 14, second: 10, free: [13], service: [14, ['Motor being repaired', 'मोटर ठीक हो रही है']] },
  concentrator: { n: 16, second: 13, free: [12], service: [16, ['Compressor service', 'कंप्रेसर की सर्विस']] },
  bipap: { n: 10, second: 8, free: [5, 9] },
  wheelchair: { n: 9, second: 7, free: [4, 7], service: [9, ['New tyre', 'नया टायर']] },
  monitor: { n: 5, second: 99, free: [1, 4] },
  suction: { n: 6, second: 99, free: [3, 5], service: [6, CLEANING] },
};

const WORK: Partial<Record<KindId, T2>> = {
  bed: ['Oil the joints, check brakes', 'जोड़ों में तेल, ब्रेक की जाँच'],
  concentrator: ['Change the filter', 'फ़िल्टर बदलना'],
  bipap: ['Change filter, test pressure', 'फ़िल्टर बदलना, दबाव की जाँच'],
  wheelchair: ['Check tyres and brakes', 'टायर और ब्रेक की जाँच'],
  monitor: ['Battery and calibration', 'बैटरी और कैलिब्रेशन'],
  suction: ['Check pump and seals', 'पंप और सील की जाँच'],
};
export const workOf = (k: KindId): T2 => WORK[k] ?? ['Full check', 'पूरी जाँच'];

export function newUnit(kind: KindId, no: number, option: string): Unit {
  return { id: `${kind}-${no}`, kind, no, option, cleaned: 0, nextService: 90, serviceWork: workOf(kind), used: 0, checks: [], log: [{ day: 0, text: ['Added to stock', 'स्टॉक में जोड़ा'] }] };
}

function units(): Unit[] {
  return (Object.keys(FLEET) as KindId[]).flatMap((kind, k) => {
    const f = FLEET[kind]!;
    const opts = MACHINES[kind].options;
    return Array.from({ length: f.n }, (_, i): Unit => {
      const no = i + 1;
      const u = newUnit(kind, no, (no >= f.second ? opts[1] : opts[0])?.id ?? opts[0]!.id);
      u.used = 3 + ((no * 7 + k * 5) % 14);
      u.cleaned = -(1 + ((no * 3 + k) % 12));
      u.nextService = 9 + ((no * 11 + k * 7) % 70);
      u.log = [
        { day: u.cleaned, text: ['Cleaned, sanitised and packed', 'साफ़, सैनिटाइज़ और पैक किया'] },
        { day: u.cleaned - 34, text: [`Service: ${u.serviceWork[0].toLowerCase()}`, `सर्विस: ${u.serviceWork[1]}`] },
        { day: -210 - no * 3, text: ['Bought for the shop', 'दुकान के लिए ख़रीदी'] },
      ];
      if (f.service?.[0] === no) u.service = f.service[1];
      if (u.service === CLEANING) u.log.unshift({ day: 0, text: ['Came back from B. Dixit', 'बी. दीक्षित से वापस आई'] });
      if (kind === 'concentrator' && no === 7) Object.assign(u, { used: 11, cleaned: -2, nextService: 21 });
      if (kind === 'monitor' && no === 4) u.nextService = 2;
      if (kind === 'concentrator' && no === 11) u.nextService = 6;
      return u;
    });
  });
}

const QUARTER = 15 * 60_000;
/** A quarter hour some minutes from now. What would fall in the night waits for the next morning. */
const soon = (min: number, now: number) => {
  const t = new Date(Math.ceil((now + min * 60_000) / QUARTER) * QUARTER);
  if (min < 60 || (t.getHours() >= 8 && t.getHours() < 22)) return t.getTime();
  if (t.getHours() >= 22) t.setDate(t.getDate() + 1);
  return t.setHours(9 + Math.floor(min / 130), 0, 0, 0);
};

type Special = Partial<Rental> & { who: T2; area: Area; end: number };
function specials(now: number): Record<string, Special> {
  return {
    'bed-6': { who: NEHA, area: 'Dayalbagh', end: 4, mine: true, plan: 'm1', paid: true, method: 'upi' },
    'concentrator-7': { who: NEHA, area: 'Dayalbagh', start: 0, end: 30, mine: true, plan: 'm1', paid: true, method: 'upi', status: 'onway', staff: 'rakesh', at: soon(20, now), ride: { p0: 0.28, secs: 75 }, fresh: true },
    'bed-4': { who: ['G. Pathak', 'जी. पाठक'], area: 'Khandari', start: 0, end: 30, plan: 'm1', paid: true, method: 'upi', status: 'ready', staff: 'rakesh', at: soon(110, now), fresh: true, night: true },
    'suction-2': { who: ['A. Singh', 'ए. सिंह'], area: 'Shahganj', end: 0, plan: 'm1', paid: false, status: 'pickup', staff: 'rakesh', at: soon(260, now) },
    'wheelchair-5': { who: ['Khan family', 'ख़ान परिवार'], area: 'Tajganj', end: 0, plan: 'm1', paid: true, status: 'pickup', staff: 'imran', at: soon(330, now) },
    'bipap-3': { who: ['P. Mishra', 'पी. मिश्रा'], area: 'Sikandra', end: -4, plan: 'm1', paid: false },
    'bed-9': { who: ['R. Gupta', 'आर. गुप्ता'], area: 'Kamla Nagar', end: 26, plan: 'm1', paid: false, extended: 1 },
    'monitor-2': { who: ['S. Yadav', 'एस. यादव'], area: 'Khandari', end: 24, plan: 'm1', paid: false },
    'bed-11': { who: ['K. Jain', 'के. जैन'], area: 'Lohamandi', end: 0, plan: 'd15', paid: true },
    'concentrator-3': { who: ['D. Chauhan', 'डी. चौहान'], area: 'Balkeshwar', end: 0, plan: 'm1', paid: true },
    'wheelchair-2': { who: ['U. Devi', 'यू. देवी'], area: 'Namner', end: 0, plan: 'd7', paid: true },
    'bipap-6': { who: ['H. Goyal', 'एच. गोयल'], area: 'Kamla Nagar', start: 0, end: 30, plan: 'm1', paid: true, fresh: true, night: true },
    'wheelchair-6': { who: ['J. Thomas', 'जे. थॉमस'], area: 'Agra Cantt', start: 0, end: 15, plan: 'd15', paid: true, fresh: true },
    'concentrator-9': { who: ['I. Qureshi', 'आई. कुरैशी'], area: 'Tajganj', start: 0, end: 7, plan: 'd7', paid: true, fresh: true, night: true },
  };
}

function rentals(all: Unit[], now: number): Rental[] {
  const special = specials(now);
  const out: Rental[] = [];
  let i = 0;
  for (const u of all) {
    if (u.service || FLEET[u.kind]!.free.includes(u.no)) continue;
    i++;
    const s = special[u.id];
    const plan: PlanId = s?.plan ?? (['m1', 'd15', 'm1', 'm3'] as const)[i % 4]!;
    const end = s?.end ?? 1 + ((i * 7 + u.no * 3) % Math.min(27, PLANS[plan].days - 1));
    const o = optionOf(u.kind, u.option);
    out.push({
      id: `r-${u.id}`, kind: u.kind, option: u.option, unit: u.id, who: who(i * 5), area: AREA[(i * 3 + u.no) % AREA.length]!,
      plan, start: end - PLANS[plan].days, end, rent: planPrice(o.month, plan), deposit: o.deposit, paid: true, status: 'here', proof: {}, ...s,
    });
  }
  const fresh = (id: string, kind: KindId, option: string, name: T2, area: Area, start: number, plan: PlanId, at: number, night?: true): Rental => ({
    id, kind, option, who: name, area, plan, start, end: start + PLANS[plan].days, rent: planPrice(optionOf(kind, option).month, plan), deposit: optionOf(kind, option).deposit,
    paid: true, method: 'upi', status: 'new', at, fresh: true, night, proof: {},
  });
  out.push(
    fresh('r-new-1', 'wheelchair', 'standard', ['M. Agarwal', 'एम. अग्रवाल'], 'Kamla Nagar', 1, 'm1', soon(60 * 20, now)),
    fresh('r-new-2', 'bipap', 'bipap', ['T. Rathore', 'टी. राठौर'], 'Balkeshwar', 1, 'm1', soon(60 * 22, now)),
  );
  return out;
}

const care = (now: number): Care[] => {
  const c = (id: string, service: Care['service'], staff: StaffId, shift: Care['shift'], start: number, n: number, name: T2, area: Area, price: number, helps: number[], more: Partial<Care> = {}): Care => ({ id, service, staff, shift, start, days: n, who: name, area, price: price * n, helps, notes: [], ...more });
  return [
    c('c-1', 'nurse', 'sunita', '12d', -2, 5, NEHA, 'Dayalbagh', 1200, [0, 2, 5], {
      mine: true,
      notes: [
        { at: now - 2.2 * 3_600_000, mood: 'good', bp: '128/82', sugar: '138', text: ['Walked to the window twice. Dressing changed, wound is dry.', 'दो बार खिड़की तक चले। पट्टी बदली, घाव सूखा है।'] },
        { at: now - 26 * 3_600_000, mood: 'same', bp: '134/86', sugar: '151', text: ['Ate half of lunch. Slept for two hours in the afternoon.', 'दोपहर का आधा खाना खाया। दो घंटे सोए।'] },
      ],
    }),
    c('c-2', 'nurse', 'sunita', '12d', 4, 2, ['K. Jain', 'के. जैन'], 'Lohamandi', 1200, [0]),
    c('c-3', 'nurse', 'meena', '24', 0, 2, ['Saxena family', 'सक्सेना परिवार'], 'Khandari', 2000, [3, 4]),
    c('c-4', 'nurse', 'meena', '24', 3, 2, ['T. Rathore', 'टी. राठौर'], 'Balkeshwar', 2000, [0, 1]),
    c('c-5', 'attendant', 'arun', '12n', 1, 3, ['H. Goyal', 'एच. गोयल'], 'Kamla Nagar', 700, [0, 2]),
    c('c-6', 'attendant', 'arun', '12d', 5, 2, ['C. Lal', 'सी. लाल'], 'Shahganj', 700, [3]),
    c('c-7', 'elder', 'kavita', '12d', 0, 1, ['L. Bansal', 'एल. बंसल'], 'Tajganj', 700, [0, 1]),
    c('c-8', 'attendant', 'kavita', '24', 2, 2, ['Mathur family', 'माथुर परिवार'], 'Dayalbagh', 1100, [0, 1, 2]),
    c('c-9', 'physio', 'rohit', 'visit', -3, 9, ['V. Sharma', 'वी. शर्मा'], 'Lohamandi', 500, [0]),
  ];
};

/* Nine families, 38,500 rupees this week. */
const dues = (): Due[] => {
  const d = (id: string, name: T2, what: T2, amount: number, day: number, more: Partial<Due> = {}): Due => ({ id, who: name, what, amount, day, ...more });
  return [
    d('d-1', ['P. Mishra', 'पी. मिश्रा'], ['BiPAP no. 3', 'बाईपैप नं. 3'], 5000, -4, { rental: 'r-bipap-3' }),
    d('d-2', ['A. Singh', 'ए. सिंह'], ['Suction no. 2', 'सक्शन नं. 2'], 2500, 0, { rental: 'r-suction-2' }),
    d('d-3', ['R. Gupta', 'आर. गुप्ता'], ['Bed no. 9, one more month', 'बेड नं. 9, एक महीना और'], 6000, 1, { rental: 'r-bed-9' }),
    d('d-4', ['S. Yadav', 'एस. यादव'], ['Monitor no. 2', 'मॉनिटर नं. 2'], 5500, 1, { rental: 'r-monitor-2' }),
    d('d-5', ['B. Dixit', 'बी. दीक्षित'], ['Oxygen no. 14, 10 litre', 'ऑक्सीजन नं. 14, 10 लीटर'], 7500, 2),
    d('d-6', ['N. Tiwari', 'एन. तिवारी'], ['Oxygen no. 2', 'ऑक्सीजन नं. 2'], 4500, 3),
    d('d-7', ['W. Ansari', 'डब्ल्यू. अंसारी'], ['Oxygen no. 10', 'ऑक्सीजन नं. 10'], 4500, 4),
    d('d-8', ['O. Prakash', 'ओ. प्रकाश'], ['Wheelchair no. 8', 'व्हीलचेयर नं. 8'], 1500, 5),
    d('d-9', ['R. Kushwaha', 'आर. कुशवाहा'], ['Wheelchair no. 3', 'व्हीलचेयर नं. 3'], 1500, 6),
    d('d-10', NEHA, ['Oxygen no. 7, 1 month', 'ऑक्सीजन नं. 7, 1 महीना'], 4500, 0, { paid: 0, method: 'upi', mine: true, rental: 'r-concentrator-7' }),
    d('d-11', NEHA, ['Bed no. 6, 1 month', 'बेड नं. 6, 1 महीना'], 6000, -26, { paid: -26, method: 'upi', mine: true, rental: 'r-bed-6' }),
    d('d-12', ['G. Pathak', 'जी. पाठक'], ['Bed no. 4, 1 month', 'बेड नं. 4, 1 महीना'], 6000, 0, { paid: 0, method: 'upi' }),
    d('d-13', ['H. Goyal', 'एच. गोयल'], ['BiPAP no. 6, 1 month', 'बाईपैप नं. 6, 1 महीना'], 5000, 0, { paid: 0, method: 'cash' }),
    d('d-14', ['K. Jain', 'के. जैन'], ['Bed no. 11, 15 days', 'बेड नं. 11, 15 दिन'], 2150, -2, { paid: -2, method: 'upi' }),
  ];
};

const orders = (): Order[] => [
  { id: 'o-1', type: 'refill', who: ['U. Devi', 'यू. देवी'], area: 'Namner', lines: [['Large cylinder, refill', 'बड़ा सिलेंडर, रिफिल']], price: 450, day: 1, slot: ['9 to 11 AM', 'सुबह 9 से 11'], hour: 9, status: 'ready', staff: 'imran' },
  { id: 'o-2', type: 'sample', who: ['C. Lal', 'सी. लाल'], area: 'Shahganj', lines: [['Blood count (CBC)', 'ख़ून की जाँच (CBC)'], ['Sugar, fasting', 'शुगर, ख़ाली पेट']], price: 480, day: 1, slot: ['7 to 9 AM', 'सुबह 7 से 9'], hour: 7, status: 'new' },
];

const trips = (now: number): Trip[] => [
  { id: 't-1', van: 'transfer', who: ['O. Prakash', 'ओ. प्रकाश'], from: 'Kamla Nagar', to: 'sr', says: [['Dialysis', 'डायलिसिस']], status: 'planned', t0: now, day: 1, slot: '9 AM to 12', hour: 9, vehicle: 'v1', km: 9, fare: 900 },
  { id: 't-2', van: 'oxygen', who: ['Khan family', 'ख़ान परिवार'], from: 'Tajganj', to: 'sn', says: [['Trouble breathing', 'साँस की तकलीफ़']], status: 'reached', t0: now - 27 * 3_600_000, day: -1, vehicle: 'v2', km: 7, fare: 1800, rated: 5 },
];

const notes = (now: number): Note[] => [
  { id: 'n-1', to: 'family', icon: 'truck', title: ['Oxygen machine is on the way', 'ऑक्सीजन मशीन रास्ते में है'], body: ['Rakesh has left the shop. Tap to see the van.', 'राकेश दुकान से निकल चुके हैं। वैन देखने के लिए छुएँ।'], at: now - 9 * 60_000, link: '/track/r-concentrator-7' },
  { id: 'n-2', to: 'family', icon: 'notes', title: ['Sunita wrote today’s note', 'सुनीता ने आज का नोट लिखा'], body: ['BP 128/82. Walked to the window twice.', 'बीपी 128/82। दो बार खिड़की तक चले।'], at: now - 2.2 * 3_600_000, link: '/care' },
  { id: 'n-3', to: 'owner', icon: 'alarm', title: ['BiPAP no. 3 is 4 days late', 'बाईपैप नं. 3, 4 दिन लेट है'], body: ['P. Mishra, Sikandra. Rent of ₹5,000 is also due.', 'पी. मिश्रा, सिकंदरा। ₹5,000 किराया भी बाकी है।'], at: now - 3 * 3_600_000, link: '/owner/unit/bipap-3' },
  { id: 'n-4', to: 'owner', icon: 'calendar', title: ['3 bookings came in at night', 'रात में 3 बुकिंग आईं'], body: ['The app took them while the shop slept.', 'दुकान बंद थी, ऐप ने बुकिंग ले ली।'], at: now - 6 * 3_600_000, link: '/owner/rentals' },
  { id: 'n-5', to: 'team', icon: 'truck', title: ['3 jobs today, Rakesh', 'राकेश, आज 3 काम हैं'], body: ['First stop: Dayalbagh, oxygen machine.', 'पहला पड़ाव: दयालबाग, ऑक्सीजन मशीन।'], at: now - 40 * 60_000, link: '/team' },
];

export const AUTOS: { id: string; name: T2; does: T2; icon: string }[] = [
  { id: 'reply', icon: 'chat', name: ['Instant reply', 'तुरंत जवाब'], does: ['Answers every new enquiry on WhatsApp, day or night.', 'हर नई पूछताछ का व्हाट्सऐप पर जवाब, दिन-रात।'] },
  { id: 'papers', icon: 'papers', name: ['Papers done', 'काग़ज़ पूरे'], does: ['Sends the signed agreement to the family and to you.', 'साइन किया समझौता परिवार और आपको भेजता है।'] },
  { id: 'informed', icon: 'truck', name: ['Family informed', 'परिवार को ख़बर'], does: ['Tells the family when the van leaves and when it arrives.', 'वैन निकलने और पहुँचने पर परिवार को बताता है।'] },
  { id: 'reminder', icon: 'bell', name: ['Rent reminder', 'किराए की याद'], does: ['Reminds families two days before rent is due.', 'किराए से दो दिन पहले याद दिलाता है।'] },
  { id: 'extend', icon: 'calendar', name: ['Return or extend?', 'वापस या बढ़ाएँ?'], does: ['Asks three days before the last day.', 'आख़िरी दिन से तीन दिन पहले पूछता है।'] },
  { id: 'again', icon: 'clean', name: ['Ready again', 'फिर तैयार'], does: ['Starts the cleaning list when a machine comes back.', 'मशीन लौटते ही सफ़ाई की सूची शुरू करता है।'] },
  { id: 'refill', icon: 'wind', name: ['Oxygen refill', 'ऑक्सीजन रिफिल'], does: ['Asks cylinder families before it runs out.', 'सिलेंडर ख़त्म होने से पहले पूछता है।'] },
  { id: 'stock', icon: 'boxes', name: ['Stock alert', 'स्टॉक अलर्ट'], does: ['Warns you when one or none is left.', 'एक या कोई न बचे तो आपको बताता है।'] },
  { id: 'service', icon: 'wrench', name: ['Service and filters', 'सर्विस और फ़िल्टर'], does: ['Warns you two days before a service is due.', 'सर्विस से दो दिन पहले बताता है।'] },
  { id: 'review', icon: 'star', name: ['Google review', 'गूगल रिव्यू'], does: ['Asks happy families for a review after pickup.', 'पिकअप के बाद ख़ुश परिवारों से रिव्यू माँगता है।'] },
  { id: 'shift', icon: 'clock', name: ['Shift reminder', 'शिफ़्ट की याद'], does: ['Reminds nurses and attendants the evening before.', 'नर्स और अटेंडेंट को एक शाम पहले याद दिलाता है।'] },
  { id: 'nine', icon: 'moon', name: ['9 PM summary', 'रात 9 बजे का हिसाब'], does: ['Sends you the day in five lines.', 'दिन भर का हाल पाँच लाइन में भेजता है।'] },
];

export const PATIENT: Patient = {
  name: ['S.K. Verma', 'एस.के. वर्मा'], call: ['Papa', 'पापा'], age: 68, blood: 'B+',
  conditions: ['Breathing trouble (COPD), high BP', 'साँस की बीमारी (COPD), हाई बीपी'], allergies: ['Penicillin', 'पेनिसिलिन'],
  medicines: ['BP tablet in the morning, inhaler twice a day', 'सुबह बीपी की गोली, दिन में दो बार इनहेलर'], doctor: ['Family doctor, S.N. Medical College', 'पारिवारिक डॉक्टर, एस.एन. मेडिकल कॉलेज'], contact: '',
};

export interface Sent { id: string; auto: string; to: T2; text: T2; at: number }
const sent = (now: number): Sent[] => [
  { id: 's-1', auto: 'informed', to: NEHA, text: ['Rakesh has left with your oxygen machine.', 'राकेश आपकी ऑक्सीजन मशीन लेकर निकल चुके हैं।'], at: now - 9 * 60_000 },
  { id: 's-2', auto: 'papers', to: NEHA, text: ['Your agreement for Oxygen no. 7 is signed.', 'ऑक्सीजन नं. 7 का समझौता साइन हो गया।'], at: now - 95 * 60_000 },
  { id: 's-3', auto: 'extend', to: ['K. Jain', 'के. जैन'], text: ['Bed no. 11 ends today. Return or extend?', 'बेड नं. 11 का आज आख़िरी दिन है। वापस या बढ़ाएँ?'], at: now - 4 * 3_600_000 },
  { id: 's-4', auto: 'reply', to: ['T. Rathore', 'टी. राठौर'], text: ['BiPAP is free from tomorrow, ₹5,000 a month.', 'बाईपैप कल से मिल जाएगा, ₹5,000 महीना।'], at: now - 7 * 3_600_000 },
];

/** Rent collected in each of the last six months, in rupees. Sample. */
export const INCOME = [142_000, 151_500, 149_000, 163_500, 171_000, 186_500];

export function seed(now = Date.now()) {
  const all = units();
  return {
    units: all, rentals: rentals(all, now), care: care(now), dues: dues(), orders: orders(), trips: trips(now), notes: notes(now), sent: sent(now), patient: PATIENT,
    autos: Object.fromEntries(AUTOS.map((a) => [a.id, true])) as Record<string, boolean>,
  };
}

export const placeName = (to: Trip['to']): T2 => (to === 'home' ? ['Home', 'घर'] : HOSPITALS[to].name);
