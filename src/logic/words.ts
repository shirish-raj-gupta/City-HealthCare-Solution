import type { KindId, ServiceId } from '../data/catalog';
import type { StaffId } from '../data/types';

/* What people type and say, in English, Hindi and Hindi written in English letters. */

/** Same letters for the same sound: no nukta, one nasal mark, lower case, single spaces. */
export const norm = (s: string) => ` ${s.normalize('NFC').toLowerCase().replace(/\u093c/g, '').replace(/ँ/g, 'ं').replace(/[’'`]/g, '').replace(/[^\p{L}\p{M}\p{N}+₹]+/gu, ' ').trim()} `;

const cache = new Map<string, string>();
const clean = (w: string) => {
  let c = cache.get(w);
  if (c === undefined) cache.set(w, (c = norm(w).slice(0, -1).trimStart()));
  return c;
};
/** English-letter words must start a word; a trailing `|` also ends it. Hindi words match anywhere. */
export const has = (text: string, words: readonly string[]) =>
  words.some((w) => {
    const whole = w.endsWith('|');
    const c = clean(whole ? w.slice(0, -1) : w);
    return text.includes(`${/^[\x20-\x7e]/.test(c) ? ' ' : ''}${c}${whole ? ' ' : ''}`);
  });

const KIND: Record<KindId, string[]> = {
  bed: ['bed|', 'beds|', 'hospital bed', 'palang', 'khaat', 'बेड', 'पलंग', 'खाट'],
  concentrator: ['concentrat', 'oxygen', 'oxigen', 'oxyzen', 'o2|', 'ऑक्सीजन', 'आक्सीजन', 'कंसंट्रेटर', 'कन्संट्रेटर'],
  bipap: ['bipap', 'bi pap', 'bipep', 'baipap', 'cpap', 'c pap', 'sleep machine', 'apnea', 'बाईपैप', 'बाइपैप', 'बायपैप', 'सीपैप'],
  wheelchair: ['wheelchair', 'wheel chair', 'whelchair', 'pahiye wali', 'व्हीलचेयर', 'व्हील चेयर', 'वीलचेयर', 'वील चेयर', 'पहिए वाली', 'पहिये वाली'],
  monitor: ['monitor', 'moniter', 'मॉनिटर', 'मोनिटर', 'मॉनीटर'],
  suction: ['suction', 'sakshan', 'सक्शन'],
  pump: ['pump|', 'syringe', 'infusion', 'पंप', 'पम्प', 'सिरिंज', 'इन्फ्यूजन'],
  cylinder: ['cylinder', 'cylender', 'silinder', 'silindar', 'सिलेंडर', 'सिलिंडर', 'सिलेण्डर', 'सिलैंडर'],
  ventilator: ['ventilat', 'ventilet', 'वेंटिलेटर', 'वैंटिलेटर', 'वेन्टिलेटर'],
  nebulizer: ['nebuli', 'nebula', 'nebuliser', 'bhaap', 'bhap|', 'inhal', 'नेबुलाइजर', 'नेबुलाईजर', 'भाप'],
  anesthesia: ['anesth', 'anaesth', 'एनेस्थ', 'एनेस्थीसिया'],
};

const SYMPTOM: [KindId[], string[]][] = [
  [['concentrator', 'bipap'], ['breath', 'saans', 'sans|', 'saas|', 'copd', 'saturation', 'spo2', 'सांस']],
  [['nebulizer', 'concentrator'], ['asthma', 'dama|', 'अस्थमा', 'दमा']],
  [['wheelchair', 'bed'], ['cant walk', 'cannot walk', 'can not walk', 'unable to walk', 'not able to walk', 'chal nahi', 'chalne me', 'चल नही', 'चलने में', 'fractur', 'haddi', 'हड्डी', 'फ्रैक्चर', 'knee', 'ghutn', 'घुटन', 'hip|', 'कूल्ह']],
  [['bed'], ['bedridden', 'bed ridden', 'bedsore', 'lying down', 'bistar', 'बिस्तर', 'gir jaat', 'गिर जा', 'falls at night', 'sit up', 'baith nahi', 'बैठ नह']],
  [['suction', 'nebulizer'], ['phlegm', 'flem|', 'mucus', 'balgam', 'cough', 'khansi', 'बलगम', 'कफ', 'खांसी']],
  [['bed', 'monitor', 'concentrator'], ['icu', 'आईसीयू', 'आइसीयू', 'operation', 'surgery', 'opration', 'ऑपरेशन', 'आपरेशन', 'सर्जरी', 'discharge', 'chhutti', 'chutti', 'छुट्टी', 'डिस्चार्ज']],
];

/** Machines named in the text. "Oxygen cylinder" is a cylinder, not a concentrator too. */
export function kindsIn(t: string): KindId[] {
  const out = (Object.keys(KIND) as KindId[]).filter((k) => has(t, KIND[k]));
  return out.includes('cylinder') && !has(t, ['concentrat', 'कंसंट्रेटर']) ? out.filter((k) => k !== 'concentrator') : out;
}
/** Machines that usually help with what is described. */
export const helpFor = (t: string): KindId[] => [...new Set(SYMPTOM.flatMap(([k, w]) => (has(t, w) ? k : [])))];

const SERVICE: Record<ServiceId, string[]> = {
  nurse: ['nurse', 'nars|', 'nurs|', 'sister|', 'injection', 'dressing', 'drip|', 'wound', 'feeding tube', 'catheter', 'नर्स', 'सिस्टर', 'इंजेक्शन', 'ड्रिप', 'घाव', 'पट्टी'],
  attendant: ['attendant', 'attendent', 'ward boy', 'wardboy', 'caretaker', 'care taker', 'helper', 'aaya|', 'bath', 'nehla', 'nahla', 'अटेंडेंट', 'अटेंडेन्ट', 'वार्ड बॉय', 'आया चाहिए', 'नहला'],
  elder: ['elder', 'old age', 'buzurg', 'bujurg', 'company for', 'akele rehte', 'बुजुर्ग', 'अकेले रह'],
  physio: ['physio', 'fizio', 'exercise', 'kasrat', 'lakwa', 'paralys', 'after stroke', 'after a stroke', 'फिजियो', 'कसरत', 'लकव', 'लकवा'],
};
export const servicesIn = (t: string) => (Object.keys(SERVICE) as ServiceId[]).filter((k) => has(t, SERVICE[k]));

const PEOPLE: Record<StaffId, string[]> = {
  rakesh: ['rakesh', 'राकेश'], imran: ['imran', 'इमरान'], suresh: ['suresh', 'सुरेश'], sunita: ['sunita', 'suneeta', 'सुनीता'],
  meena: ['meena', 'mina|', 'मीना'], arun: ['arun', 'अरुण', 'अरूण'], kavita: ['kavita', 'कविता'], rohit: ['rohit', 'रोहित'],
};
export const staffIn = (t: string) => (Object.keys(PEOPLE) as StaffId[]).find((k) => has(t, PEOPLE[k]));

const HI_DIGIT = '०१२३४५६७८९';
/** First number in the text, in either script. */
export const numberIn = (t: string) => {
  const m = t.replace(/[०-९]/g, (d) => String(HI_DIGIT.indexOf(d))).match(/\d+/);
  return m ? Number(m[0]) : undefined;
};

/** What a search box should show for these words: named machines first, then ones that help. */
export const machinesFor = (q: string) => {
  const t = norm(q);
  return [...new Set([...kindsIn(t), ...helpFor(t)])];
};
