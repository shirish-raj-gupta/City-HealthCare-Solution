import { AREAS } from '../data/agra';
import { MACHINES, SERVICES, SHOP, VANS } from '../data/catalog';
import type { KindId, ServiceId } from '../data/catalog';
import { INCOME, STAFF, TEAM, VEHICLES } from '../data/seed';
import { monthPrice, rideAt } from '../data/store';
import type { State } from '../data/store';
import type { Card, Mode, Msg, StaffId } from '../data/types';
import { clock, day, days, low, rupee } from '../lib/format';
import type { T2 } from '../lib/i18n';
import { backOn, clash, dueThisWeek, holder, isLate, needsYou, onDuty, planPrice, stock, sum, unitLabel, unitName, unitState } from './rules';
import { has, helpFor, kindsIn, norm, numberIn, servicesIn, staffIn } from './words';

/* Saathi. Answers come from rules on this phone and the shop's own data, not from an AI model.
   It never gives doses, machine settings or a diagnosis, and emergency words always bring the call buttons. */

export type Intent =
  | 'sos' | 'medical' | 'hello' | 'thanks' | 'human' | 'where' | 'papers' | 'deposit'
  | 'howto' | 'price' | 'extend' | 'return' | 'track' | 'refill' | 'medicines' | 'test' | 'ambulance' | 'mine' | 'room' | 'machine' | 'service'
  | 'late' | 'dues' | 'unit' | 'free' | 'duty' | 'jobs' | 'income' | 'needs' | 'clean' | 'unknown';

export interface Heard { intent: Intent; kinds: KindId[]; services: ServiceId[]; staff?: StaffId; no?: number; text: string }

const W = {
  sos: ['not breathing', 'cant breathe', 'cannot breathe', 'can not breathe', 'stopped breathing', 'unconscious', 'not waking', 'fainted', 'collapsed', 'chest pain', 'heart attack', 'heavy bleeding', 'bleeding a lot', 'choking', 'turning blue', 'seizure', 'emergency', 'emergancy', 'sos|',
    'behosh', 'hosh nahi', 'saans nahi', 'sans nahi', 'saas nahi', 'seene me dard', 'seene mein dard', 'sine me dard', 'chhati me dard', 'chhati mein dard', 'dil ka daura', 'daura pad', 'khoon bah', 'khoon nahi ruk', 'jaldi bachao', 'bachao|',
    'बेहोश', 'होश नह', 'सांस नह', 'सांस रुक', 'सीने में दर्द', 'छाती में दर्द', 'दिल का दौरा', 'दौरा पड़', 'खून बह', 'खून नहीं रुक', 'बचाओ', 'इमरजेंसी', 'इमर्जेंसी', 'आपातकाल'],
  stroke: ['stroke', 'स्ट्रोक'],
  after: ['after', 'recover', 'last ', 'month', 'week', 'year', 'physio', 'exercise', 'ke baad', 'pehle', 'के बाद', 'पहले', 'महीन'],
  dose: ['dose', 'dosage', 'how many litre', 'how many liter', 'kitne litre', 'kitna litre', 'kitna flow', 'what flow', 'flow rate', 'flow kitna', 'which medicine', 'what medicine', 'konsi dawa', 'kaun si dawa', 'kaunsi dawa', 'konsi goli', 'what pressure', 'pressure kitna', 'kitna pressure', 'which setting', 'settings', 'setting kya', 'change the setting', 'is it serious', 'diagnos', 'what disease', 'kya bimari', 'should i increase', 'should i give', 'badha du', 'kam kar du', 'fever', 'bukhar', 'normal oxygen level', 'oxygen level',
    'खुराक', 'कितने लीटर', 'कितना लीटर', 'कितना फ्लो', 'फ्लो कितना', 'कौन सी दवा', 'कौनसी दवा', 'कौन सी गोली', 'कितना दबाव', 'दबाव कितना', 'सेटिंग', 'क्या बीमारी', 'कौन सी बीमारी', 'बढ़ा दूं', 'कम कर दूं', 'बुखार'],
  how: ['how to', 'how do i', 'how does', 'how should', 'kaise', 'kese|', 'steps', 'guide', 'show me how', 'कैसे', 'तरीका'],
  use: ['use|', 'use ', 'run|', 'start|', 'clean|', 'work|', 'wear', 'chala', 'lagau', 'lagaye', 'lagana', 'saaf', 'istemal', 'चला', 'लगा', 'साफ', 'इस्तेमाल'],
  price: ['price', 'cost', 'rent for', 'how much', 'rate|', 'rates', 'charge', 'fees', 'fee|', 'kitne ka', 'kitne ki', 'kitne me', 'kitna kiraya', 'kiraya', 'kitna lagega', 'kitna paisa', 'kitne paise', 'daam', 'दाम', 'कीमत', 'किराया', 'कितने का', 'कितने की', 'कितने में', 'कितना लगेगा', 'कितने रुपए', 'कितने पैसे', 'रेट'],
  extend: ['extend', 'keep it longer', 'keep longer', 'keep the', 'more days', 'more month', 'one more', 'aur rakh', 'aur din', 'badhana', 'badha do', 'badhao', 'badhani', 'और रख', 'और दिन', 'बढ़ाना', 'बढ़ा दो', 'बढ़ाओ', 'बढ़ानी', 'एक महीना और'],
  back: ['return', 'pick up the', 'pickup', 'take it back', 'take back', 'wapas', 'vapas', 'wapis', 'vapis', 'le jao', 'lauta', 'वापस', 'वापिस', 'लौटा', 'ले जाओ', 'ले जाइए'],
  track: ['where is my', 'where is the van', 'where is rakesh', 'track', 'when will it', 'when will my', 'kab aayeg', 'kab aaeg', 'kab tak', 'kahan hai', 'kaha hai', 'kahan pahunch', 'delivery', 'कब आएग', 'कब तक', 'कहां है', 'कहां पहुंच', 'डिलीवरी'],
  refill: ['refill', 'khatam', 'khali ho', 'empty', 'running out', 'रिफिल', 'खत्म', 'खाली हो'],
  meds: ['medicine', 'dawa|', 'dawai', 'dawaa', 'tablet', 'gloves', 'diaper', 'cotton', 'mask chahiye', 'chemist', 'दवा', 'दवाई', 'गोली', 'दस्ताने', 'डायपर'],
  test: ['blood test', 'blood sample', 'sample|', 'test|', 'tests|', 'lab|', 'sugar', 'cbc', 'khoon ki jaanch', 'khoon ki janch', 'jaanch', 'janch', 'खून की जांच', 'जांच', 'सैंपल', 'शुगर', 'टेस्ट'],
  amb: ['ambulance', 'ambulence', 'embulance', 'ambulanse', 'एम्बुलेंस', 'एंबुलेंस', 'ऐम्बुलेंस', 'एम्बुलेन्स'],
  deposit: ['deposit', 'security', 'refund', 'advance', 'jama rashi', 'जमा राशि', 'डिपॉजिट', 'सिक्योरिटी', 'एडवांस', 'रिफंड'],
  papers: ['document', 'papers', 'id proof', 'aadhaar', 'aadhar', 'adhar', 'prescription', 'parcha', 'kagaz', 'kagaj', 'agreement', 'दस्तावेज', 'कागज', 'आधार', 'पर्चा', 'पर्ची', 'पहचान पत्र'],
  shop: ['address', 'open|', 'timing', 'time does the shop', 'shop kahan', 'dukaan', 'dukan', 'location', 'where is the shop', 'where are you', 'पता|', 'पता क्या', 'दुकान', 'कब खुल', 'समय क्या'],
  human: ['talk to', 'speak to', 'human', 'owner|', 'customer care', 'phone number', 'call me', 'call the shop', 'baat kar', 'number do', 'helpline', 'बात कर', 'नंबर', 'फोन कर', 'मालिक'],
  mine: ['my rental', 'my machine', 'what have i', 'my booking', 'meri booking', 'mera order', 'kitne din bache', 'how many days', 'days left', 'last day', 'when does', 'मेरी बुकिंग', 'मेरी मशीन', 'कितने दिन बच', 'आखिरी दिन', 'कब खत्म'],
  hello: ['hello', 'hi|', 'hey|', 'namaste', 'namaskar', 'ram ram', 'good morning', 'good evening', 'नमस्ते', 'नमस्कार', 'राम राम', 'हेलो', 'हैलो'],
  thanks: ['thank', 'thanks', 'dhanyavad', 'dhanyawad', 'shukriya', 'theek hai', 'thik hai', 'धन्यवाद', 'शुक्रिया', 'ठीक है'],
  late: ['late|', 'overdue', 'not returned', 'let hai', 'der ho', 'nahi lauta', 'लेट', 'देर', 'नहीं लौटा'],
  dues: ['due|', 'dues', 'pending', 'collect', 'baki', 'baaki', 'udhar', 'who owes', 'payment', 'paisa lena', 'बाकी', 'उधार', 'पैसा लेना', 'पैसे लेने', 'भुगतान', 'वसूल'],
  free: ['free', 'available', 'in stock', 'stock|', 'left|', 'khali|', 'bachi', 'bache|', 'kitni hai', 'kitne hai', 'खाली', 'बची', 'स्टॉक', 'कितनी है', 'कितने है', 'उपलब्ध'],
  duty: ['duty', 'shift', 'roster', 'who is on', 'working today', 'kaun aa raha', 'kaun hai', 'kaun ja', 'ड्यूटी', 'शिफ्ट', 'कौन आ रह', 'कौन है', 'कौन जा'],
  jobs: ['deliver', 'jobs', 'job|', 'today', 'pick up', 'pickup', 'kaam|', 'next stop', 'schedule', 'route', 'aaj', 'डिलीवरी', 'काम', 'आज', 'रास्ता'],
  income: ['income', 'earn', 'revenue', 'kamai', 'kamaya', 'this month', 'business', 'sales', 'profit', 'कमाई', 'कमाया', 'इस महीने', 'धंधा', 'बिक्री'],
  needs: ['what should i', 'needs me', 'attention', 'summary', 'whats new', 'how is the shop', 'kya karna', 'kya chal', 'haal', 'क्या करना', 'हाल', 'हिसाब', 'क्या चल'],
  whereUnit: ['where is', 'who has', 'kiske paas', 'kis ke paas', 'kahan', 'kaha|', 'कहां', 'किसके पास', 'किस के पास'],
  clean: ['clean', 'saaf', 'sanit', 'safai', 'साफ', 'सफाई', 'सैनिटाइज'],
  want: ['need', 'want', 'book', 'chahiye', 'chaiye', 'cahiye', 'require', 'arrange', 'send', 'set up', 'setup', 'coming home', 'ghar aa', 'लाना', 'चाहिए', 'चाहिये', 'बुक', 'भेज', 'घर आ', 'जरूरत'],
} satisfies Record<string, string[]>;

/** Reads one message. `last` is the machine the chat was about, for "how much is it?". */
export function understand(raw: string, mode: Mode = 'family', last?: KindId): Heard {
  const t = norm(raw);
  const named = kindsIn(t);
  const services = servicesIn(t);
  const staff = staffIn(t);
  const no = numberIn(t);
  const is = (k: keyof typeof W) => has(t, W[k]);
  const say = (intent: Intent, kinds = named): Heard => ({ intent, kinds, services, staff, no, text: t });

  if (is('sos') && !named.includes('anesthesia')) return say('sos');
  if (is('stroke') && !is('after')) return say('sos');
  if (is('dose') && !is('price') && !(is('meds') && is('want'))) return say('medical', named.length || !last ? named : [last]);

  if (mode === 'owner') {
    if (is('late')) return say('late');
    if (is('dues')) return say('dues');
    if (is('income')) return say('income');
    if (named.length && no !== undefined && no < 100) return say('unit');
    if (is('amb')) return say('ambulance');
    if (staff || (services.length && (is('free') || is('duty'))) || is('duty')) return say('duty');
    if (named.length && (is('free') || is('whereUnit') || is('want') || !is('price'))) return say('free');
    if (is('needs')) return say('needs');
    if (is('free')) return say('free');
    if (is('jobs') || is('track')) return say('jobs');
  }
  if (mode === 'team') {
    if (is('clean')) return say('clean');
    if (named.length && no !== undefined && no < 100) return say('unit');
    if (is('how') && named.length) return say('howto');
    if (is('duty')) return say('duty');
    if (is('jobs') || is('track') || is('whereUnit')) return say('jobs');
  }

  const about = named.length ? named : last ? [last] : [];
  if (is('amb')) return say('ambulance');
  if (is('refill')) return say('refill');
  if (is('how') && about.length && (named.length || is('use'))) return say('howto', about);
  if (is('price')) return services.length && !named.length ? say('service') : about.length ? say('price', about) : helpFor(t).length ? say('machine', helpFor(t)) : say('price');
  if (is('extend')) return say('extend', about);
  if (is('back')) return say('return', about);
  if (is('deposit')) return say('deposit');
  if (is('mine')) return say('mine');
  if (is('track') && !is('want')) return is('shop') ? say('where') : say('track');
  const help = helpFor(t);
  if (named.length + services.length > 1 || (help.length > 2 && !named.length) || (help.length > 1 && services.length)) return say('room', [...new Set([...named, ...(named.length ? [] : help)])]);
  if (named.length) return say('machine');
  if (is('test')) return say('test');
  if (is('meds')) return say('medicines');
  if (services.length) return say('service');
  if (help.length) return say('machine', help);
  if (is('papers')) return say('papers');
  if (is('human')) return say('human');
  if (is('shop')) return say('where');
  if (is('thanks')) return say('thanks');
  if (is('hello')) return say('hello');
  return say('unknown');
}

/* ---------- Answers ---------- */

export interface Reply { text: T2; cards?: Card[] }

const both = (f: (i: 0 | 1) => string): T2 => [f(0), f(1)];
const lower = (t: T2): T2 => [low(t[0]), t[1]];
const listing = (names: T2[]): T2 => both((i) => (names.length < 2 ? (names[0]?.[i] ?? '') : `${names.slice(0, -1).map((n) => n[i]).join(', ')} ${i ? 'और' : 'and'} ${names[names.length - 1]![i]}`));
const from = (s: State, k: KindId) => Math.min(...MACHINES[k].options.map((o) => monthPrice(s, k, o.id)));
const go = (to: string, en: string, hi: string): Card => ({ t: 'go', to, label: [en, hi] });

/** The last machine this chat was about. */
export const lastKind = (chat: Msg[]): KindId | undefined => {
  for (const m of [...chat].reverse()) for (const c of m.cards ?? []) if ('kind' in c) return c.kind;
  return undefined;
};

export function reply(h: Heard, s: State): Reply {
  const my = s.rentals.filter((r) => r.mine && r.status !== 'done');
  const about = h.kinds.length ? my.filter((r) => h.kinds.includes(r.kind)) : my;
  const one = h.kinds[0];

  switch (h.intent) {
    case 'sos':
      return { text: ['Call now. Stay with the patient and keep the phone on speaker.', 'अभी फ़ोन करें। मरीज़ के पास रहें और फ़ोन स्पीकर पर रखें।'], cards: [{ t: 'sos' }] };
    case 'medical':
      return {
        text: ['I cannot answer that. Doses, flow and machine settings come only from your doctor. If the patient looks worse than usual, call the doctor or 108.', 'इसका जवाब सिर्फ़ आपके डॉक्टर दे सकते हैं। दवा की मात्रा, फ़्लो और मशीन की सेटिंग वही बताते हैं। हालत बिगड़ती लगे तो डॉक्टर या 108 को फ़ोन करें।'],
        cards: [{ t: 'shop' }, ...(one ? [{ t: 'steps', kind: one } as Card] : [])],
      };
    case 'hello':
      return s.mode === 'owner'
        ? { text: ['Namaste. Ask me where a machine is, who is late or who has to pay.', 'नमस्ते। पूछिए कौन सी मशीन कहाँ है, कौन लेट है, किससे पैसे लेने हैं।'] }
        : s.mode === 'team'
          ? { text: ['Namaste. Ask me about your next job, or how to clean a machine.', 'नमस्ते। अगला काम या मशीन की सफ़ाई के बारे में पूछिए।'] }
          : { text: ['Namaste. Tell me how the patient is, or what the doctor asked for.', 'नमस्ते। बताइए मरीज़ कैसे हैं, या डॉक्टर ने क्या लाने को कहा है।'] };
    case 'thanks':
      return { text: ['You are welcome. I am here day and night.', 'आपका स्वागत है। मैं दिन-रात यहीं हूँ।'] };
    case 'human':
      return { text: ['Here is the shop. They pick up day and night.', 'यह रही दुकान। दिन-रात फ़ोन उठाते हैं।'], cards: [{ t: 'shop' }] };
    case 'where':
      return { text: [`We are at ${SHOP.address[0]}. Open day and night.`, `हमारा पता: ${SHOP.address[1]}। दिन-रात खुली है।`], cards: [{ t: 'shop' }] };
    case 'papers':
      return { text: ['One photo ID, your address and a signature on the phone. For oxygen, BiPAP, pump and ventilator, also the doctor’s note. A photo of each is enough.', 'एक पहचान पत्र, पता और फ़ोन पर साइन। ऑक्सीजन, बाईपैप, पंप और वेंटिलेटर के लिए डॉक्टर की पर्ची भी। सबकी फ़ोटो काफ़ी है।'] };
    case 'deposit': {
      const held = my.reduce((t, r) => t + r.deposit, 0);
      return { text: both((i) => (i ? `मशीन वापस आते ही जमा राशि लौट जाती है।${held ? ` अभी दुकान के पास आपके ${rupee(held)} जमा हैं।` : ''}` : `The deposit comes back when the machine does.${held ? ` The shop holds ${rupee(held)} of yours now.` : ''}`)), cards: [go('/rentals', 'See my rentals', 'मेरे किराए देखें')] };
    }
    case 'howto':
      return { text: [`Here is how to use the ${lower(MACHINES[one!].name)[0]}.`, `${MACHINES[one!].name[1]} ऐसे चलाएँ।`], cards: [{ t: 'steps', kind: one! }] };
    case 'price': {
      if (!one) return { text: [`Rent starts at ${rupee(from(s, 'nebulizer'))} a month for a nebulizer and ${rupee(from(s, 'bed'))} for a hospital bed. Which one do you need?`, `नेबुलाइज़र ${rupee(from(s, 'nebulizer'))} महीने से, हॉस्पिटल बेड ${rupee(from(s, 'bed'))} महीने से। आपको क्या चाहिए?`], cards: [go('/rent', 'See every price', 'सारे दाम देखें')] };
      const m = MACHINES[one];
      if (m.enquire) return { text: ['That one goes to hospitals and clinics. Please ask the shop for a quote.', 'यह अस्पताल और क्लिनिक के लिए है। दाम दुकान से पूछ लें।'], cards: [{ t: 'shop' }] };
      const p = from(s, one);
      return { text: [`${m.name[0]} starts at ${rupee(p)} a month, or ${rupee(planPrice(p, 'd7'))} for 7 days. We bring it home and set it up.`, `${m.name[1]} ${rupee(p)} महीने से, या 7 दिन के ${rupee(planPrice(p, 'd7'))}। घर लाकर लगा भी देंगे।`], cards: h.kinds.slice(0, 3).map((kind): Card => ({ t: 'machine', kind })) };
    }
    case 'extend': {
      const r = [...about].filter((x) => x.status === 'here').sort((a, b) => a.end - b.end)[0];
      return r
        ? { text: [`Your ${lower(MACHINES[r.kind].name)[0]} ends in ${days(r.end)[0]}. Keep it for how long?`, `${MACHINES[r.kind].name[1]} के ${days(r.end)[1]} बचे हैं। कितने दिन और रखना है?`], cards: [{ t: 'rental', id: r.id }] }
        : { text: ['You have nothing on rent that can be extended yet.', 'अभी बढ़ाने के लिए कोई मशीन आपके पास नहीं है।'], cards: [go('/rent', 'See equipment', 'मशीनें देखें')] };
    }
    case 'return': {
      const list = about.filter((x) => x.status === 'here');
      return list.length
        ? { text: ['Choose a day and we collect it from your home. The deposit comes back after a quick check.', 'दिन चुनें, हम घर से ले जाएँगे। जाँच के बाद जमा राशि वापस मिलेगी।'], cards: list.slice(0, 3).map((r): Card => ({ t: 'rental', id: r.id })) }
        : { text: ['There is no machine of ours in your home right now.', 'अभी आपके घर में हमारी कोई मशीन नहीं है।'] };
    }
    case 'track': {
      const r = my.find((x) => x.status === 'onway') ?? my.find((x) => x.status === 'ready' || x.status === 'new');
      if (!r) return { text: ['Nothing is on its way to you right now.', 'अभी आपके लिए कुछ रास्ते में नहीं है।'], cards: my[0] ? [go('/rentals', 'See my rentals', 'मेरे किराए देखें')] : undefined };
      const name = TEAM[r.staff ?? 'rakesh'].name;
      if (r.status !== 'onway') return { text: [`Your ${lower(MACHINES[r.kind].name)[0]} is booked for ${day(r.start, 'en')}${r.at ? `, ${clock(r.at)}` : ''}.`, `${MACHINES[r.kind].name[1]} ${day(r.start, 'hi')}${r.at ? `, ${clock(r.at, 'hi')}` : ''} को आएगी।`], cards: [{ t: 'rental', id: r.id }] };
      const there = rideAt(r.ride ?? { p0: 0, secs: 1 }) >= 1;
      return { text: there ? [`${name[0]} is at your door with it.`, `${name[1]} उसे लेकर दरवाज़े पर हैं।`] : [`${name[0]} is on the way with it.`, `${name[1]} उसे लेकर रास्ते में हैं।`], cards: [go(`/track/${r.id}`, 'See the van', 'वैन देखें')] };
    }
    case 'refill':
      return { text: ['We bring a full cylinder and take the empty one. Small ₹250, large ₹450.', 'भरा सिलेंडर लाते हैं, ख़ाली ले जाते हैं। छोटा ₹250, बड़ा ₹450।'], cards: [go('/medicines?tab=refill', 'Order a refill', 'रिफिल मँगाएँ')] };
    case 'medicines':
      return { text: ['Send a photo of the prescription, or pick gloves, diapers and dressings from the list.', 'पर्ची की फ़ोटो भेजें, या सूची से दस्ताने, डायपर और पट्टी चुनें।'], cards: [go('/medicines', 'Order medicines', 'दवा मँगाएँ')] };
    case 'test':
      return { text: ['Someone comes home for the sample. The visit is ₹100 plus the test.', 'सैंपल लेने घर आते हैं। आने के ₹100 और जाँच के पैसे अलग।'], cards: [go('/medicines?tab=tests', 'Book a test', 'जाँच बुक करें')] };
    case 'ambulance': {
      if (s.mode === 'owner') {
        const live = s.trips.filter((t) => ['finding', 'assigned', 'coming', 'arrived', 'riding'].includes(t.status));
        const plan = s.trips.filter((t) => t.status === 'planned');
        return { text: live.length ? [`${live.length} ambulance ${live.length === 1 ? 'trip is' : 'trips are'} running now.`, `अभी ${live.length} एम्बुलेंस चल रही है।`] : [`All ${VEHICLES.length} vans are free now. ${plan.length} planned ${plan.length === 1 ? 'trip' : 'trips'}.`, `अभी सारी ${VEHICLES.length} वैन ख़ाली हैं। ${plan.length} यात्रा तय है।`], cards: [go('/owner/dispatch', 'Open the ambulance board', 'एम्बुलेंस बोर्ड खोलें')] };
      }
      return { text: [`If it is an emergency, call 108 first, it is free. Our own vans start at ${rupee(VANS.basic.base)}.`, `इमरजेंसी हो तो पहले 108 पर फ़ोन करें, यह मुफ़्त है। हमारी वैन ${rupee(VANS.basic.base)} से।`], cards: [{ t: 'sos' }, go('/ambulance', 'Book our ambulance', 'हमारी एम्बुलेंस बुक करें')] };
    }
    case 'mine':
      return my.length
        ? { text: [`You have ${my.length} ${my.length === 1 ? 'rental' : 'rentals'}.`, `आपकी ${my.length} मशीनें किराए पर हैं।`], cards: my.slice(0, 3).map((r): Card => ({ t: 'rental', id: r.id })) }
        : { text: ['You have no rentals yet.', 'अभी कोई मशीन किराए पर नहीं है।'], cards: [go('/rent', 'See equipment', 'मशीनें देखें')] };
    case 'room': {
      const nurse = h.services.length > 0;
      const kinds = h.kinds.filter((k) => !MACHINES[k].enquire);
      const total = kinds.reduce((t, k) => t + from(s, k), 0);
      const names = [...kinds.map((k) => lower(MACHINES[k].tag)), ...(nurse ? [lower(SERVICES[h.services[0]!].name)] : [])];
      return {
        text: both((i) => (i ? `${listing(names)[1]}। ${total ? `मशीनें ${rupee(total)} महीने से।` : ''} डॉक्टर ने कुछ और कहा हो तो जोड़ लें।` : `${listing(names)[0].replace(/^./, (c) => c.toUpperCase())}. ${total ? `Machines from ${rupee(total)} a month.` : ''} Add anything else the doctor asked for.`)),
        cards: [{ t: 'room', kinds, nurse }],
      };
    }
    case 'machine': {
      const m = MACHINES[one!];
      const named = kindsIn(h.text).length > 0;
      return {
        text: named ? [`${m.name[0]}: ${m.line[0]}`, `${m.name[1]}: ${m.line[1]}`] : ['These usually help. Please go by what your doctor asked for.', 'ये आम तौर पर काम आती हैं। डॉक्टर ने जो कहा है, वही लें।'],
        cards: h.kinds.slice(0, 3).map((kind): Card => ({ t: 'machine', kind })),
      };
    }
    case 'service':
      return { text: [SERVICES[h.services[0]!].line[0], SERVICES[h.services[0]!].line[1]], cards: h.services.slice(0, 2).map((service): Card => ({ t: 'care', service })) };

    /* Owner */
    case 'late': {
      const late = s.rentals.filter(isLate).sort((a, b) => a.end - b.end);
      return late.length
        ? { text: [`${late.length === 1 ? 'One machine is' : `${late.length} machines are`} late.`, `${late.length} मशीन लेट है।`], cards: late.slice(0, 4).map((r): Card => ({ t: 'late', id: r.id })) }
        : { text: ['Nothing is late. Every machine is inside its dates.', 'कुछ भी लेट नहीं है। हर मशीन समय पर है।'] };
    }
    case 'dues': {
      const d = dueThisWeek(s.dues);
      return { text: [`${rupee(sum(d))} to collect this week from ${d.length} families.`, `इस हफ़्ते ${d.length} परिवारों से ${rupee(sum(d))} लेने हैं।`], cards: [{ t: 'dues' }] };
    }
    case 'income': {
      const [a, b] = [INCOME[INCOME.length - 1]!, INCOME[INCOME.length - 2]!];
      return { text: [`${rupee(a)} collected last month, ${rupee(a - b)} more than the month before.`, `पिछले महीने ${rupee(a)} आए, उससे पहले से ${rupee(a - b)} ज़्यादा।`], cards: [go('/owner/reports', 'Open the report', 'रिपोर्ट खोलें')] };
    }
    case 'unit': {
      const id = `${one}-${h.no}`;
      const u = s.units.find((x) => x.id === id);
      if (!u) return { text: [`There is no ${unitName(one!, h.no!)[0]} in your list.`, `सूची में ${unitName(one!, h.no!)[1]} नहीं है।`], cards: s.mode === 'owner' ? [{ t: 'stock', kind: one! }] : undefined };
      const r = holder(s.rentals, id);
      const st = unitState(u, s.rentals);
      const where: T2 = r
        ? [`${unitLabel(id)[0]} is with ${r.who[0]}, ${r.area}${st === 'late' ? `, ${days(-r.end)[0]} late` : `, until ${day(r.end, 'en')}`}.`, `${unitLabel(id)[1]} ${r.who[1]}, ${AREAS[r.area][1]} के पास है${st === 'late' ? `, ${days(-r.end)[1]} लेट` : `, ${day(r.end, 'hi')} तक`}।`]
        : u.service
          ? [`${unitLabel(id)[0]} is in the shop. ${u.service[0]}.`, `${unitLabel(id)[1]} दुकान में है। ${u.service[1]}।`]
          : [`${unitLabel(id)[0]} is in the shop, clean and free.`, `${unitLabel(id)[1]} दुकान में है, साफ़ और ख़ाली।`];
      return { text: where, cards: [r && st === 'late' && s.mode === 'owner' ? { t: 'late', id: r.id } : go(s.mode === 'owner' ? `/owner/unit/${id}` : `/team/unit/${id}`, 'Open its history', 'इसका इतिहास खोलें')] };
    }
    case 'free': {
      const c = stock(s.units, s.rentals, one);
      if (!one) return { text: [`${c.free} machines are free and ${c.out} of ${c.total} are out.`, `${c.free} मशीनें ख़ाली हैं, ${c.total} में से ${c.out} बाहर हैं।`], cards: [go('/owner/stock', 'Open stock', 'स्टॉक खोलें')] };
      const m = MACHINES[one];
      if (!c.total) return { text: [`You do not keep ${lower(m.name)[0]} in your own stock. It comes from a partner.`, `${m.name[1]} आपके स्टॉक में नहीं है, पार्टनर से आती है।`] };
      const b = backOn(s.units, s.rentals, one);
      return { text: c.free ? [`${m.name[0]}: ${c.free} of ${c.total} free.`, `${m.name[1]}: ${c.total} में से ${c.free} ख़ाली।`] : [`None free. The next ${lower(m.tag)[0]} is back ${b === undefined ? 'later' : day(b, 'en')}.`, `कोई ख़ाली नहीं। अगली ${m.tag[1]} ${b === undefined ? 'बाद में' : day(b, 'hi')} आएगी।`], cards: h.kinds.slice(0, 3).map((kind): Card => ({ t: 'stock', kind })) };
    }
    case 'duty': {
      const role = h.services[0] ? SERVICES[h.services[0]].role : undefined;
      const care = STAFF.filter((id) => ['nurse', 'attendant', 'physio'].includes(TEAM[id].role) && (!role || TEAM[id].role === role));
      if (h.staff) {
        const c = onDuty(s.care, h.staff, 0);
        const n = TEAM[h.staff].name;
        const off = TEAM[h.staff].off.includes(0);
        return { text: c ? [`${n[0]} is with ${c.who[0]} today, ${c.area}.`, `${n[1]} आज ${c.who[1]}, ${AREAS[c.area][1]} के यहाँ हैं।`] : off ? [`${n[0]} has the day off.`, `${n[1]} की आज छुट्टी है।`] : [`${n[0]} is free today.`, `${n[1]} आज ख़ाली हैं।`], cards: [{ t: 'staff', id: h.staff }] };
      }
      const at = has(h.text, ['tomorrow', 'kal|', 'कल']) ? 1 : 0;
      const free = care.filter((id) => !onDuty(s.care, id, at) && !clash(s.care, id, TEAM[id].off, at, 1, '12d') && !s.blocked.includes(id));
      const when: T2 = at ? ['tomorrow', 'कल'] : ['today', 'आज'];
      return { text: free.length ? [`${listing(free.map((id) => TEAM[id].name))[0]} ${free.length === 1 ? 'is' : 'are'} free ${when[0]}.`, `${when[1]} ${listing(free.map((id) => TEAM[id].name))[1]} ख़ाली हैं।`] : [`Everyone is on duty ${when[0]}.`, `${when[1]} सब ड्यूटी पर हैं।`], cards: [...free.slice(0, 2).map((id): Card => ({ t: 'staff', id })), go(s.mode === 'team' ? '/team/duty' : '/owner/roster', 'Open the roster', 'ड्यूटी चार्ट खोलें')] };
    }
    case 'jobs': {
      const list = s.rentals.filter((r) => (r.status === 'ready' || r.status === 'onway' || r.status === 'pickup') && (s.mode === 'owner' || r.staff === s.staff)).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
      const next = list[0];
      if (!next) return { text: ['No deliveries or pickups are waiting.', 'कोई डिलीवरी या पिकअप बाकी नहीं है।'] };
      const what: T2 = next.status === 'pickup' ? ['pick up', 'लाना है'] : ['deliver', 'पहुँचाना है'];
      const m = next.unit ? unitLabel(next.unit) : MACHINES[next.kind].name;
      return { text: [`${list.length} ${list.length === 1 ? 'job' : 'jobs'} left. Next: ${what[0]} ${m[0]}, ${next.who[0]}, ${next.area}${next.at ? `, ${clock(next.at)}` : ''}.`, `${list.length} काम बाकी। अगला: ${m[1]} ${what[1]}, ${next.who[1]}, ${AREAS[next.area][1]}${next.at ? `, ${clock(next.at, 'hi')}` : ''}।`], cards: [go(s.mode === 'owner' ? '/owner/dispatch' : `/team/job/${next.id}`, 'Open it', 'खोलें')] };
    }
    case 'needs': {
      const n = needsYou(s);
      return { text: n.length ? [`${n.length} things need you. The first ones are on your Today page.`, `${n.length} काम आपका इंतज़ार कर रहे हैं। सबसे ज़रूरी "आज" पर सबसे ऊपर हैं।`] : ['All clear. Nothing needs you right now.', 'सब ठीक है। अभी कुछ बाकी नहीं।'], cards: [go('/owner', 'Open Today', '"आज" खोलें')] };
    }
    case 'clean':
      return { text: ['Wipe with sanitiser, change the filter or cover, test it for five minutes, pack it, then tick the list on its page.', 'सैनिटाइज़र से पोंछें, फ़िल्टर या कवर बदलें, पाँच मिनट चलाकर देखें, पैक करें, फिर मशीन के पेज पर सूची में टिक करें।'], cards: [go('/team/scan', 'Scan the machine', 'मशीन स्कैन करें')] };
    default:
      return s.mode === 'family'
        ? { text: ['I did not get that. Tell me the machine, or what is troubling the patient. You can also call the shop.', 'यह समझ नहीं आया। मशीन का नाम या मरीज़ की तकलीफ़ बताइए। दुकान को फ़ोन भी कर सकते हैं।'], cards: [{ t: 'shop' }] }
        : { text: ['I did not get that. Try a machine and its number, like “BiPAP 3”.', 'यह समझ नहीं आया। मशीन और नंबर बोलिए, जैसे “बाईपैप 3”।'] };
  }
}

export const answer = (raw: string, s: State): Reply => reply(understand(raw, s.mode, lastKind(s.chats[s.mode])), s);

/** Questions worth trying, per side of the app. */
export const TRY: Record<Mode, T2[]> = {
  family: [
    ['Papa is coming home after surgery, need bed, oxygen and a nurse', 'ऑपरेशन के बाद पापा घर आ रहे हैं, बेड, ऑक्सीजन और नर्स चाहिए'],
    ['Where is my oxygen machine?', 'मेरी ऑक्सीजन मशीन कहाँ है?'],
    ['How much is a wheelchair?', 'व्हीलचेयर कितने की है?'],
    ['How do I use the BiPAP?', 'बाईपैप कैसे चलाएँ?'],
    ['Keep the bed one more month', 'बेड एक महीना और रखना है'],
  ],
  team: [['What is my next job?', 'मेरा अगला काम क्या है?'], ['How do I clean a machine?', 'मशीन कैसे साफ़ करें?'], ['Who has BiPAP 3?', 'बाईपैप 3 किसके पास है?'], ['How to use suction?', 'सक्शन कैसे चलाएँ?']],
  owner: [['Who is late?', 'कौन लेट है?'], ['Where is BiPAP 3?', 'बाईपैप 3 कहाँ है?'], ['How much to collect this week?', 'इस हफ़्ते कितना पैसा लेना है?'], ['Is any oxygen machine free?', 'कोई ऑक्सीजन मशीन ख़ाली है?'], ['Which nurse is free tomorrow?', 'कल कौन सी नर्स ख़ाली है?']],
};

