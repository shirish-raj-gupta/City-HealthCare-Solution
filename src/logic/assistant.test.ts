// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { act, useStore } from '../data/store';
import type { Mode } from '../data/types';
import { answer, understand } from './assistant';
import type { Intent } from './assistant';
import { machinesFor } from './words';

const SAID: [Mode, string, Intent, string?][] = [
  // Emergencies, however they are said
  ['family', 'Papa is not breathing', 'sos'],
  ['family', 'papa behosh ho gaye hain', 'sos'],
  ['family', 'सीने में दर्द हो रहा है', 'sos'],
  ['family', 'heart attack aa gaya jaldi', 'sos'],
  ['family', 'पापा को साँस नहीं आ रही', 'sos'],
  ['family', 'she is having a stroke', 'sos'],
  ['owner', 'emergency at the shop', 'sos'],
  ['team', 'मरीज़ बेहोश है', 'sos'],
  // Never a dose, a setting or a diagnosis
  ['family', 'how many litres of oxygen should I set?', 'medical'],
  ['family', 'kitne litre oxygen deni hai', 'medical'],
  ['family', 'BiPAP ka pressure kitna rakhu', 'medical', 'bipap'],
  ['family', 'which medicine for fever', 'medical'],
  ['family', 'ऑक्सीजन का फ़्लो कितना रखें', 'medical', 'concentrator'],
  ['family', 'should I increase the flow', 'medical'],
  // Machines
  ['family', 'I need a wheelchair', 'machine', 'wheelchair'],
  ['family', 'wheel chair chahiye', 'machine', 'wheelchair'],
  ['family', 'हॉस्पिटल बेड चाहिए', 'machine', 'bed'],
  ['family', 'oxygen cylinder chahiye', 'machine', 'cylinder'],
  ['family', 'ऑक्सीजन मशीन चाहिए', 'machine', 'concentrator'],
  ['family', 'mummy ko saans lene me dikkat hai', 'machine', 'concentrator'],
  ['family', 'दादी चल नहीं पातीं', 'machine', 'wheelchair'],
  ['family', 'balgam bahut hai', 'machine', 'suction'],
  ['family', 'she has asthma', 'machine', 'nebulizer'],
  // A whole room in one sentence
  ['family', 'Papa is coming home after surgery, need bed, oxygen and a nurse', 'room', 'bed'],
  ['family', 'ऑपरेशन के बाद पापा घर आ रहे हैं, बेड, ऑक्सीजन और नर्स चाहिए', 'room', 'bed'],
  ['family', 'bed aur monitor bhej do', 'room', 'bed'],
  ['family', 'set up an ICU at home', 'room', 'bed'],
  // Money, papers and use
  ['family', 'How much is a wheelchair?', 'price', 'wheelchair'],
  ['family', 'bed kitne ka hai', 'price', 'bed'],
  ['family', 'बाईपैप का किराया', 'price', 'bipap'],
  ['family', 'what is the rate', 'price'],
  ['family', 'How do I use the BiPAP?', 'howto', 'bipap'],
  ['family', 'nebulizer kaise chalaye', 'howto', 'nebulizer'],
  ['family', 'सक्शन कैसे चलाएँ', 'howto', 'suction'],
  ['family', 'what documents do you need', 'papers'],
  ['family', 'when will I get my deposit', 'deposit'],
  // Rentals
  ['family', 'Where is my oxygen machine?', 'track'],
  ['family', 'machine kab tak aayegi', 'track'],
  ['family', 'Keep the bed one more month', 'extend', 'bed'],
  ['family', 'बेड एक महीना और रखना है', 'extend', 'bed'],
  ['family', 'wheelchair wapas karni hai', 'return', 'wheelchair'],
  ['family', 'how many days left', 'mine'],
  // Everything else a family asks
  ['family', 'cylinder khatam ho gaya', 'refill'],
  ['family', 'dawai mangani hai', 'medicines'],
  ['family', 'blood test at home', 'test'],
  ['family', 'ख़ून की जाँच करानी है', 'test'],
  ['family', 'ambulance chahiye', 'ambulance'],
  ['family', 'रात के लिए नर्स चाहिए', 'service'],
  ['family', 'physio after a stroke last month', 'service'],
  ['family', 'where is the shop', 'where'],
  ['family', 'I want to talk to someone, talk to the owner', 'human'],
  ['family', 'namaste', 'hello'],
  ['family', 'dhanyavad', 'thanks'],
  ['family', 'qwerty zxcv', 'unknown'],
  // The owner
  ['owner', 'Who is late?', 'late'],
  ['owner', 'कौन लेट है', 'late'],
  ['owner', 'Where is BiPAP 3?', 'unit', 'bipap'],
  ['owner', 'बाईपैप ३ कहाँ है', 'unit', 'bipap'],
  ['owner', 'How much to collect this week?', 'dues'],
  ['owner', 'kitna paisa baki hai', 'dues'],
  ['owner', 'Is any oxygen machine free?', 'free', 'concentrator'],
  ['owner', 'kitne bed khali hai', 'free', 'bed'],
  ['owner', 'Which nurse is free tomorrow?', 'duty'],
  ['owner', 'sunita kahan hai', 'duty'],
  ['owner', 'aaj ki delivery', 'jobs'],
  ['owner', 'is mahine ki kamai', 'income'],
  ['owner', 'what should I do first', 'needs'],
  // The team
  ['team', 'What is my next job?', 'jobs'],
  ['team', 'मशीन कैसे साफ़ करें', 'clean'],
  ['team', 'Who has BiPAP 3?', 'unit', 'bipap'],
];

describe('what people say', () => {
  it.each(SAID)('%s: %s', (mode, text, intent, first) => {
    const h = understand(text, mode);
    expect(h.intent).toBe(intent);
    if (first) expect(h.kinds[0]).toBe(first);
  });

  it('remembers the machine the chat was about', () => {
    expect(understand('how much is it?', 'family', 'bipap')).toMatchObject({ intent: 'price', kinds: ['bipap'] });
    expect(understand('kaise chalaye', 'family', 'suction')).toMatchObject({ intent: 'howto', kinds: ['suction'] });
  });

  it('finds machines by trouble as well as by name', () => {
    expect(machinesFor('saans')).toContain('concentrator');
    expect(machinesFor('oxygen cylinder')).toEqual(['cylinder']);
    expect(machinesFor('zzz')).toEqual([]);
  });
});

describe('what it answers', () => {
  beforeEach(() => act.reset());
  const ask = (mode: Mode, text: string) => {
    act.mode(mode);
    return answer(text, useStore.getState());
  };

  it('always puts call buttons on an emergency', () => {
    for (const mode of ['family', 'team', 'owner'] as const) expect(ask(mode, 'chest pain').cards).toEqual([{ t: 'sos' }]);
  });
  it('refuses settings and never quotes a number for them', () => {
    const r = ask('family', 'how many litres of oxygen should I set?');
    expect(r.text[0]).toMatch(/cannot answer/);
    expect(r.text[0].replace('108', '')).not.toMatch(/\d/);
  });
  it('builds the room from one sentence', () => {
    expect(ask('family', 'need bed, oxygen and a nurse').cards).toEqual([{ t: 'room', kinds: ['bed', 'concentrator'], nurse: true }]);
  });
  it('tells the owner who has a machine, from the shop’s own data', () => {
    expect(ask('owner', 'where is bipap 3').text[0]).toBe('BiPAP no. 3 is with P. Mishra, Sikandra, 4 days late.');
    expect(ask('owner', 'how much to collect').text[0]).toContain('₹38,500');
  });
  it('has both languages for every answer it can give', () => {
    for (const [mode, text] of SAID) {
      const r = ask(mode, text);
      expect(r.text[0], text).toBeTruthy();
      expect(r.text[1], text).toMatch(/[\u0900-\u097f]/);
      expect(r.text[0] + r.text[1], text).not.toMatch(/undefined|NaN/);
    }
  });
});
