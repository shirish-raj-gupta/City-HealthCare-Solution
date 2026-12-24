import type { T2 } from '../lib/i18n';
import type { V3 } from '../three/kit';

/* Every price here is sample data until the shop confirms its rate card. */

export type KindId = 'bed' | 'concentrator' | 'bipap' | 'wheelchair' | 'monitor' | 'suction' | 'pump' | 'cylinder' | 'ventilator' | 'nebulizer' | 'anesthesia';
export type Need = 'breathing' | 'moving' | 'icu';

export interface Option { id: string; name: T2; short: T2; month: number; deposit: number; /** Replaces "machine, option" where that would say the same thing twice. */ full?: T2 }
export interface Machine {
  id: KindId;
  name: T2;
  /** Short name for labels and chips. */
  tag: T2;
  line: T2;
  need: Need;
  options: Option[];
  comes: T2[];
  steps: T2[];
  /** Points on the 3D model worth looking at. */
  spots: { at: V3; text: T2 }[];
  /** Ask for the doctor's note when booking. */
  rx?: true;
  /** Hospitals and clinics only: no online price. */
  enquire?: true;
}

export const NEEDS: Record<Need, T2> = {
  breathing: ['Breathing', 'साँस'],
  moving: ['Bed and moving', 'बेड और चलना'],
  icu: ['ICU care', 'आईसीयू'],
};

export const MACHINES: Record<KindId, Machine> = {
  bed: {
    id: 'bed', need: 'moving',
    name: ['Hospital bed', 'हॉस्पिटल बेड'], tag: ['Bed', 'बेड'],
    line: ['Lifts the back and knees. Side rails stop falls at night.', 'पीठ और घुटने ऊपर उठते हैं। साइड रेल रात में गिरने से बचाती है।'],
    options: [
      { id: 'electric', name: ['Electric, with a remote', 'इलेक्ट्रिक, रिमोट वाला'], short: ['Electric', 'इलेक्ट्रिक'], month: 6000, deposit: 5000 },
      { id: 'manual', name: ['Manual, with a crank', 'मैनुअल, हैंडल वाला'], short: ['Manual', 'मैनुअल'], month: 3600, deposit: 3000 },
    ],
    comes: [['Mattress with a washable cover', 'धुलने वाले कवर के साथ गद्दा'], ['Side rails on both sides', 'दोनों तरफ़ साइड रेल'], ['Drip pole', 'ड्रिप स्टैंड'], ['Fitting in your room', 'कमरे में फ़िटिंग']],
    steps: [
      ['Press down the lock on all four wheels before anyone sits on the bed.', 'बैठने से पहले चारों पहियों का लॉक दबाएँ।'],
      ['Lift the back slowly and ask the patient if it feels right.', 'पीठ धीरे-धीरे उठाएँ और मरीज़ से पूछें कि ठीक लग रहा है या नहीं।'],
      ['Keep both side rails up when the patient is alone or asleep.', 'मरीज़ अकेला हो या सो रहा हो तो दोनों साइड रेल ऊपर रखें।'],
      ['Hang the remote where the patient can reach it.', 'रिमोट वहाँ टाँगें जहाँ मरीज़ का हाथ पहुँचे।'],
    ],
    spots: [
      { at: [-0.6, 0.95, 0], text: ['Back lifts to a sitting position', 'पीठ बैठने तक उठती है'] },
      { at: [0.42, 0.9, 0.49], text: ['Side rails fold down', 'साइड रेल नीचे मुड़ जाती है'] },
      { at: [0.82, 0.14, 0.4], text: ['Wheels lock with your foot', 'पहिए पैर से लॉक होते हैं'] },
    ],
  },
  concentrator: {
    id: 'concentrator', need: 'breathing', rx: true,
    name: ['Oxygen concentrator', 'ऑक्सीजन कंसंट्रेटर'], tag: ['Oxygen', 'ऑक्सीजन'],
    line: ['Makes oxygen from the air in the room, day and night. No refills.', 'कमरे की हवा से दिन-रात ऑक्सीजन बनाता है। रिफिल नहीं चाहिए।'],
    options: [
      { id: '5l', name: ['5 litre', '5 लीटर'], short: ['5 L', '5 L'], month: 4500, deposit: 5000 },
      { id: '10l', name: ['10 litre', '10 लीटर'], short: ['10 L', '10 L'], month: 7500, deposit: 8000 },
    ],
    comes: [['New nose pipe, sealed', 'नई सील बंद नाक की नली'], ['Water bottle for moisture', 'नमी के लिए पानी की बोतल'], ['Spare air filter', 'एक अतिरिक्त फ़िल्टर'], ['We show you how to run it', 'चलाना हम सिखाते हैं']],
    steps: [
      ['Keep it one foot away from the wall and curtains.', 'दीवार और पर्दे से एक फुट दूर रखें।'],
      ['Fill the bottle to the line with boiled and cooled water.', 'बोतल में उबला और ठंडा किया पानी लाइन तक भरें।'],
      ['Plug it straight into the wall, not into an extension board.', 'सीधे दीवार के सॉकेट में लगाएँ, एक्सटेंशन बोर्ड में नहीं।'],
      ['Set only the flow your doctor has written. Do not change it on your own.', 'फ़्लो वही रखें जो डॉक्टर ने लिखा है। अपने आप न बदलें।'],
      ['No smoking, diya or gas flame in the same room.', 'उस कमरे में बीड़ी-सिगरेट, दीया या गैस न जलाएँ।'],
    ],
    spots: [
      { at: [0.105, 0.4, 0.2], text: ['Flow meter: the ball shows litres per minute', 'फ़्लो मीटर: गेंद बताती है कितने लीटर प्रति मिनट'] },
      { at: [-0.08, 0.4, 0.24], text: ['Water bottle keeps the nose from drying', 'पानी की बोतल से नाक नहीं सूखती'] },
      { at: [0, 0.7, -0.09], text: ['Handle and wheels to move it', 'हैंडल और पहिए, आसानी से खिसकाएँ'] },
    ],
  },
  bipap: {
    id: 'bipap', need: 'breathing', rx: true,
    name: ['BiPAP / CPAP', 'बाईपैप / सीपैप'], tag: ['BiPAP', 'बाईपैप'],
    line: ['Pushes air gently through a mask, so breathing is easier at night.', 'मास्क से हल्के दबाव की हवा देता है, रात में साँस लेना आसान होता है।'],
    options: [
      { id: 'bipap', name: ['BiPAP, two pressures', 'बाईपैप, दो दबाव'], short: ['BiPAP', 'बाईपैप'], month: 5000, deposit: 6000, full: ['BiPAP machine', 'बाईपैप मशीन'] },
      { id: 'cpap', name: ['CPAP, one pressure', 'सीपैप, एक दबाव'], short: ['CPAP', 'सीपैप'], month: 3500, deposit: 4000, full: ['CPAP machine', 'सीपैप मशीन'] },
    ],
    comes: [['New mask in your size', 'आपके नाप का नया मास्क'], ['Hose and water tank', 'पाइप और पानी की टंकी'], ['Carry bag', 'बैग'], ['Mask fitting at home', 'घर पर मास्क की फ़िटिंग']],
    steps: [
      ['Wash your face, then put the mask on while sitting up.', 'चेहरा धोकर, बैठकर मास्क लगाएँ।'],
      ['Tighten both straps equally. Two fingers should slip under them.', 'दोनों पट्टियाँ बराबर कसें। दो उँगलियाँ नीचे जानी चाहिए।'],
      ['Start the machine, breathe normally, then lie down.', 'मशीन चालू करें, सामान्य साँस लें, फिर लेटें।'],
      ['The pressures are set from your doctor’s note. Do not change them.', 'दबाव डॉक्टर की पर्ची से सेट है। इसे न बदलें।'],
      ['Rinse the mask with plain water every morning.', 'रोज़ सुबह मास्क सादे पानी से धोएँ।'],
    ],
    spots: [
      { at: [0.2, 0.09, 0.24], text: ['Soft mask, new for every patient', 'मुलायम मास्क, हर मरीज़ के लिए नया'] },
      { at: [0.087, 0.14, 0.05], text: ['Water tank warms the air', 'पानी की टंकी हवा को नम रखती है'] },
      { at: [-0.018, 0.09, 0.12], text: ['One knob to start and stop', 'चालू-बंद करने का एक बटन'] },
    ],
  },
  wheelchair: {
    id: 'wheelchair', need: 'moving',
    name: ['Wheelchair', 'व्हीलचेयर'], tag: ['Wheelchair', 'व्हीलचेयर'],
    line: ['Folds flat for the car. Big wheels the patient can push alone.', 'गाड़ी में मुड़कर आ जाती है। बड़े पहिए मरीज़ ख़ुद चला सकता है।'],
    options: [
      { id: 'standard', name: ['Standard, folding', 'साधारण, मुड़ने वाली'], short: ['Standard', 'साधारण'], month: 800, deposit: 1500 },
      { id: 'reclining', name: ['Reclining back, with commode', 'पीछे झुकने वाली, कमोड के साथ'], short: ['Reclining', 'झुकने वाली'], month: 1500, deposit: 2500 },
    ],
    comes: [['Seat cushion', 'सीट का गद्दा'], ['Fold-up footrests', 'मुड़ने वाले पायदान'], ['Safety belt', 'सेफ़्टी बेल्ट']],
    steps: [
      ['Put on both brakes before sitting down or standing up.', 'बैठने या उठने से पहले दोनों ब्रेक लगाएँ।'],
      ['Fold the footrests up first, so nobody trips.', 'पहले पायदान ऊपर मोड़ें, ताकि कोई अटके नहीं।'],
      ['Go down a ramp backwards, holding the handles.', 'ढलान पर उल्टा उतरें, हैंडल पकड़कर।'],
    ],
    spots: [
      { at: [-0.37, 0.96, 0.24], text: ['Handles for the person pushing', 'धक्का देने वाले के लिए हैंडल'] },
      { at: [-0.06, 0.58, 0.35], text: ['Hand ring on the big wheel', 'बड़े पहिए पर हाथ से चलाने का रिंग'] },
      { at: [0.53, 0.12, 0.12], text: ['Footrests fold away', 'पायदान मुड़ जाते हैं'] },
    ],
  },
  monitor: {
    id: 'monitor', need: 'icu',
    name: ['Patient monitor', 'पेशेंट मॉनिटर'], tag: ['Monitor', 'मॉनिटर'],
    line: ['Heartbeat, oxygen, pressure and temperature on one screen, with an alarm.', 'धड़कन, ऑक्सीजन, बीपी और बुख़ार एक स्क्रीन पर, अलार्म के साथ।'],
    options: [{ id: '5para', name: ['Five readings', 'पाँच रीडिंग'], short: ['5 readings', '5 रीडिंग'], month: 5500, deposit: 8000 }],
    comes: [['Finger clip and pressure cuff', 'उँगली की क्लिप और बीपी कफ़'], ['Heart leads', 'धड़कन के तार'], ['Stand with wheels', 'पहियों वाला स्टैंड'], ['Two-hour battery', 'दो घंटे की बैटरी']],
    steps: [
      ['Clip the finger sensor on a clean finger without nail polish.', 'साफ़ उँगली पर क्लिप लगाएँ, नेल पॉलिश न हो।'],
      ['Keep the screen where you can see it from the door.', 'स्क्रीन ऐसे रखें कि दरवाज़े से दिखे।'],
      ['If the alarm rings, look at the patient first, then the screen.', 'अलार्म बजे तो पहले मरीज़ को देखें, फिर स्क्रीन को।'],
      ['Write down your doctor’s limits and call if a reading crosses them.', 'डॉक्टर की बताई सीमा लिख लें, रीडिंग बाहर जाए तो फ़ोन करें।'],
    ],
    spots: [
      { at: [0.02, 0.22, 0.08], text: ['Green: heartbeat. Blue: oxygen. Yellow: breathing', 'हरा: धड़कन। नीला: ऑक्सीजन। पीला: साँस'] },
      { at: [-0.06, 0.05, 0.21], text: ['Finger clip reads oxygen', 'उँगली की क्लिप ऑक्सीजन नापती है'] },
      { at: [0, 0.31, 0.05], text: ['Red bar lights up with the alarm', 'अलार्म पर लाल पट्टी जलती है'] },
    ],
  },
  suction: {
    id: 'suction', need: 'icu',
    name: ['Suction machine', 'सक्शन मशीन'], tag: ['Suction', 'सक्शन'],
    line: ['Clears spit and phlegm when the patient cannot cough it out.', 'मरीज़ ख़ुद न निकाल पाए तो थूक और बलगम साफ़ करती है।'],
    options: [{ id: 'twin', name: ['Two jars', 'दो जार'], short: ['Two jars', 'दो जार'], month: 2500, deposit: 3000 }],
    comes: [['Two washable jars', 'धुलने वाले दो जार'], ['New suction pipes', 'नई सक्शन नलियाँ'], ['Training for one family member', 'परिवार के एक सदस्य को ट्रेनिंग']],
    steps: [
      ['Wash your hands and wear gloves.', 'हाथ धोएँ और दस्ताने पहनें।'],
      ['Use a new pipe each time. Never force it in.', 'हर बार नई नली लें। ज़ोर कभी न लगाएँ।'],
      ['Empty and wash the jar before it is three-quarters full.', 'जार तीन-चौथाई भरने से पहले ख़ाली करके धोएँ।'],
      ['Only someone shown by the nurse should do this.', 'यह वही करे जिसे नर्स ने सिखाया हो।'],
    ],
    spots: [
      { at: [-0.055, 0.26, 0.17], text: ['Pressure dial', 'दबाव का मीटर'] },
      { at: [0.086, 0.48, 0.06], text: ['Second jar works when the first is full', 'पहला भर जाए तो दूसरा जार चलता है'] },
      { at: [0.118, 0.265, 0.165], text: ['One red switch', 'एक लाल बटन'] },
    ],
  },
  pump: {
    id: 'pump', need: 'icu', rx: true,
    name: ['Infusion / syringe pump', 'इन्फ्यूज़न / सिरिंज पंप'], tag: ['Pump', 'पंप'],
    line: ['Gives medicine through the drip at one steady speed.', 'ड्रिप से दवा एक बराबर रफ़्तार से देता है।'],
    options: [
      { id: 'syringe', name: ['Syringe pump', 'सिरिंज पंप'], short: ['Syringe', 'सिरिंज'], month: 3500, deposit: 5000, full: ['Syringe pump', 'सिरिंज पंप'] },
      { id: 'infusion', name: ['Infusion pump', 'इन्फ्यूज़न पंप'], short: ['Infusion', 'इन्फ्यूज़न'], month: 3500, deposit: 5000, full: ['Infusion pump', 'इन्फ्यूज़न पंप'] },
    ],
    comes: [['Clamp for the drip pole', 'ड्रिप स्टैंड का क्लैंप'], ['Battery backup', 'बैटरी बैकअप'], ['Power cord', 'बिजली का तार']],
    steps: [
      ['Only a nurse loads the medicine and sets the speed.', 'दवा भरना और रफ़्तार सेट करना सिर्फ़ नर्स करे।'],
      ['If it beeps, do not press buttons. Call the nurse.', 'बीप बजे तो बटन न दबाएँ। नर्स को बुलाएँ।'],
      ['Keep it plugged in. The battery is only for power cuts.', 'बिजली में लगा रखें। बैटरी सिर्फ़ लाइट जाने के लिए है।'],
    ],
    spots: [
      { at: [-0.092, 0.11, 0.08], text: ['Shows how fast the medicine flows', 'दवा की रफ़्तार दिखाता है'] },
      { at: [0.158, 0.2, 0.05], text: ['Arm pushes the syringe slowly', 'यह हिस्सा सिरिंज को धीरे दबाता है'] },
    ],
  },
  cylinder: {
    id: 'cylinder', need: 'breathing', rx: true,
    name: ['Oxygen cylinder', 'ऑक्सीजन सिलेंडर'], tag: ['Cylinder', 'सिलेंडर'],
    line: ['Oxygen that works in a power cut. We bring refills home.', 'लाइट जाने पर भी ऑक्सीजन। रिफिल घर पर पहुँचाते हैं।'],
    options: [
      { id: 'small', name: ['Small, on a trolley', 'छोटा, ट्रॉली पर'], short: ['Small', 'छोटा'], month: 600, deposit: 3000 },
      { id: 'large', name: ['Large, on a trolley', 'बड़ा, ट्रॉली पर'], short: ['Large', 'बड़ा'], month: 900, deposit: 5000 },
    ],
    comes: [['Flow meter and water bottle', 'फ़्लो मीटर और पानी की बोतल'], ['Trolley', 'ट्रॉली'], ['Key', 'चाबी'], ['New nose pipe', 'नई नाक की नली']],
    steps: [
      ['Keep it upright, tied to its trolley, away from the kitchen.', 'सीधा खड़ा रखें, ट्रॉली से बँधा, रसोई से दूर।'],
      ['Open the valve slowly with the key.', 'चाबी से वाल्व धीरे खोलें।'],
      ['Ask for a refill when the needle reaches the red part.', 'सुई लाल हिस्से पर आए तो रिफिल मँगाएँ।'],
      ['No oil, grease or flame near it.', 'तेल, ग्रीस या आग पास न लाएँ।'],
    ],
    spots: [
      { at: [0.075, 0.94, 0.06], text: ['Needle shows how much is left', 'सुई बताती है कितनी बची है'] },
      { at: [0, 0.42, 0.11], text: ['Refills brought home', 'रिफिल घर पर'] },
    ],
  },
  ventilator: {
    id: 'ventilator', need: 'icu', rx: true,
    name: ['Ventilator', 'वेंटिलेटर'], tag: ['Ventilator', 'वेंटिलेटर'],
    line: ['Breathes for the patient. Set up with your own doctor.', 'मरीज़ के लिए साँस लेता है। आपके डॉक्टर के साथ लगाया जाता है।'],
    options: [{ id: 'home', name: ['Home ventilator', 'घर का वेंटिलेटर'], short: ['Home', 'घर'], month: 15000, deposit: 25000 }],
    comes: [['Breathing pipes', 'साँस की नलियाँ'], ['Water chamber', 'पानी का चैंबर'], ['Battery backup', 'बैटरी बैकअप'], ['Setup from your doctor’s note', 'डॉक्टर की पर्ची से सेटिंग']],
    steps: [
      ['A trained nurse must be in the house while it runs.', 'चलते समय घर में प्रशिक्षित नर्स होनी चाहिए।'],
      ['Never block the back or cover the machine.', 'मशीन के पीछे कुछ न रखें, ढकें नहीं।'],
      ['If the alarm does not stop, call the nurse and 108 at once.', 'अलार्म बंद न हो तो तुरंत नर्स और 108 को फ़ोन करें।'],
    ],
    spots: [
      { at: [0, 1.12, 0.11], text: ['Each breath shows here', 'हर साँस यहाँ दिखती है'] },
      { at: [0.115, 0.5, 0.06], text: ['Water chamber warms the air', 'पानी का चैंबर हवा गरम रखता है'] },
      { at: [0.34, 1.16, 0.2], text: ['Arm holds the pipes', 'नलियाँ पकड़ने वाला हाथ'] },
    ],
  },
  nebulizer: {
    id: 'nebulizer', need: 'breathing',
    name: ['Nebulizer', 'नेबुलाइज़र'], tag: ['Nebulizer', 'नेबुलाइज़र'],
    line: ['Turns medicine into a mist you breathe in.', 'दवा को भाप बनाता है, जिसे साँस से लेते हैं।'],
    options: [{ id: 'home', name: ['Home nebulizer', 'घर का नेबुलाइज़र'], short: ['Home', 'घर'], month: 500, deposit: 500 }],
    comes: [['New mask and medicine cup', 'नया मास्क और दवा का कप'], ['Air pipe', 'हवा की नली'], ['Spare filters', 'अतिरिक्त फ़िल्टर']],
    steps: [
      ['Pour in only the medicine your doctor wrote.', 'वही दवा डालें जो डॉक्टर ने लिखी है।'],
      ['Sit up, put on the mask and breathe slowly.', 'सीधे बैठें, मास्क लगाएँ और धीरे साँस लें।'],
      ['Stop when the mist stops, then wash the cup.', 'भाप बंद हो तो रोकें, फिर कप धोएँ।'],
    ],
    spots: [
      { at: [0.2, 0.12, 0.1], text: ['Medicine goes in this cup', 'दवा इस कप में डालें'] },
      { at: [-0.115, 0.1, 0.1], text: ['One green button', 'एक हरा बटन'] },
    ],
  },
  anesthesia: {
    id: 'anesthesia', need: 'icu', enquire: true,
    name: ['Anesthesia machine', 'एनेस्थीसिया मशीन'], tag: ['Anesthesia', 'एनेस्थीसिया'],
    line: ['For hospitals and clinics. Talk to the shop for a quote.', 'अस्पताल और क्लिनिक के लिए। दाम के लिए दुकान से बात करें।'],
    options: [{ id: 'ot', name: ['Operation theatre unit', 'ऑपरेशन थिएटर यूनिट'], short: ['OT unit', 'ओटी यूनिट'], month: 0, deposit: 0 }],
    comes: [['Vaporisers and monitor', 'वेपोराइज़र और मॉनिटर'], ['Installation at your hospital', 'आपके अस्पताल में इंस्टॉलेशन'], ['Service visits', 'सर्विस विज़िट']],
    steps: [['Only a trained anesthetist may use this machine.', 'यह मशीन सिर्फ़ प्रशिक्षित डॉक्टर चलाएँ।']],
    spots: [
      { at: [-0.13, 1.34, -0.06], text: ['Patient readings', 'मरीज़ की रीडिंग'] },
      { at: [-0.19, 0.98, 0.1], text: ['Bellows show each breath', 'यह हिस्सा हर साँस दिखाता है'] },
    ],
  },
};

export const KINDS = Object.keys(MACHINES) as KindId[];
export const optionOf = (kind: KindId, id: string) => MACHINES[kind].options.find((o) => o.id === id) ?? MACHINES[kind].options[0]!;

export type PlanId = 'd7' | 'd15' | 'm1' | 'm3';
export const PLANS: Record<PlanId, { name: T2; days: number; share: number }> = {
  d7: { name: ['7 days', '7 दिन'], days: 7, share: 0.35 },
  d15: { name: ['15 days', '15 दिन'], days: 15, share: 0.6 },
  m1: { name: ['1 month', '1 महीना'], days: 30, share: 1 },
  m3: { name: ['3 months', '3 महीने'], days: 90, share: 2.7 },
};

/* ---------- Care ---------- */

export type ServiceId = 'nurse' | 'attendant' | 'elder' | 'physio';
export type Shift = '12d' | '12n' | '24' | 'visit';

export const SHIFTS: Record<Shift, { name: T2; time: T2 }> = {
  '12d': { name: ['Day, 12 hours', 'दिन, 12 घंटे'], time: ['8 AM to 8 PM', 'सुबह 8 से रात 8'] },
  '12n': { name: ['Night, 12 hours', 'रात, 12 घंटे'], time: ['8 PM to 8 AM', 'रात 8 से सुबह 8'] },
  '24': { name: ['Full day, 24 hours', 'पूरा दिन, 24 घंटे'], time: ['Stays in your home', 'आपके घर पर रहेंगे'] },
  visit: { name: ['One visit a day', 'दिन में एक बार'], time: ['About 45 minutes', 'क़रीब 45 मिनट'] },
};

/** In the order people think of them. ("24" would sort itself first as an object key.) */
export const HOURS: Shift[] = ['12d', '12n', '24', 'visit'];

export interface Service { id: ServiceId; art: string; name: T2; line: T2; role: 'nurse' | 'attendant' | 'physio'; price: Partial<Record<Shift, number>>; helps: T2[] }

export const SERVICES: Record<ServiceId, Service> = {
  nurse: {
    id: 'nurse', art: 'nurse', role: 'nurse', price: { '12d': 1200, '12n': 1200, '24': 2000 },
    name: ['Critical care nurse', 'क्रिटिकल केयर नर्स'],
    line: ['For injections, drips, tubes, wounds and machines.', 'इंजेक्शन, ड्रिप, नली, घाव और मशीन के लिए।'],
    helps: [['Injections and drips', 'इंजेक्शन और ड्रिप'], ['Feeding tube', 'खाने की नली'], ['Wound dressing', 'घाव की पट्टी'], ['Suction', 'सक्शन'], ['Ventilator or BiPAP', 'वेंटिलेटर या बाईपैप'], ['Checking BP and sugar', 'बीपी और शुगर जाँच']],
  },
  attendant: {
    id: 'attendant', art: 'attendant', role: 'attendant', price: { '12d': 700, '12n': 700, '24': 1100 },
    name: ['Attendant', 'अटेंडेंट'],
    line: ['Helps the patient bathe, eat, turn and walk.', 'नहाने, खाने, करवट और चलने में मदद।'],
    helps: [['Bathing and toilet', 'नहाना और टॉयलेट'], ['Feeding', 'खाना खिलाना'], ['Turning in bed', 'करवट दिलाना'], ['Walking', 'चलाना'], ['Giving medicines on time', 'समय पर दवा देना']],
  },
  elder: {
    id: 'elder', art: 'elder', role: 'attendant', price: { '12d': 700, '12n': 700, '24': 1100 },
    name: ['Elderly care', 'बुज़ुर्गों की देखभाल'],
    line: ['Company, meals and medicines for parents at home.', 'घर पर माता-पिता का साथ, खाना और दवा।'],
    helps: [['Company and talk', 'साथ और बातचीत'], ['Meals on time', 'समय पर खाना'], ['Medicines on time', 'समय पर दवा'], ['Evening walk', 'शाम की सैर'], ['Going to the doctor', 'डॉक्टर के पास ले जाना']],
  },
  physio: {
    id: 'physio', art: 'physio', role: 'physio', price: { visit: 500 },
    name: ['Physiotherapy', 'फ़िज़ियोथेरेपी'],
    line: ['Exercises at home after a stroke, fracture or surgery.', 'लकवा, फ्रैक्चर या ऑपरेशन के बाद घर पर कसरत।'],
    helps: [['After a stroke', 'लकवे के बाद'], ['After a fracture', 'फ्रैक्चर के बाद'], ['Knee or hip surgery', 'घुटने या कूल्हे का ऑपरेशन'], ['Back or neck pain', 'कमर या गर्दन दर्द'], ['Chest physio', 'छाती की फ़िज़ियो']],
  },
};

/* ---------- Medicines, tests, refills ---------- */

export interface Item { id: string; name: T2; price: number }
export const SUPPLIES: Item[] = [
  { id: 'gloves', name: ['Gloves, box of 100', 'दस्ताने, 100 का डिब्बा'], price: 350 },
  { id: 'diapers', name: ['Adult diapers, pack of 10', 'बड़ों के डायपर, 10 का पैक'], price: 420 },
  { id: 'underpads', name: ['Bed underpads, pack of 10', 'बेड अंडरपैड, 10 का पैक'], price: 280 },
  { id: 'cannula', name: ['Nose pipe for oxygen', 'ऑक्सीजन की नाक की नली'], price: 90 },
  { id: 'dressing', name: ['Dressing kit', 'पट्टी किट'], price: 160 },
  { id: 'catheter', name: ['Suction pipes, pack of 5', 'सक्शन नली, 5 का पैक'], price: 150 },
];
export const TESTS: Item[] = [
  { id: 'cbc', name: ['Blood count (CBC)', 'ख़ून की जाँच (CBC)'], price: 300 },
  { id: 'sugar', name: ['Sugar, fasting', 'शुगर, ख़ाली पेट'], price: 80 },
  { id: 'kidney', name: ['Kidney test (KFT)', 'किडनी जाँच (KFT)'], price: 550 },
  { id: 'liver', name: ['Liver test (LFT)', 'लिवर जाँच (LFT)'], price: 550 },
  { id: 'electro', name: ['Salts in blood', 'ख़ून में नमक की जाँच'], price: 400 },
];
export const SAMPLE_VISIT = 100;
export const REFILL: Record<string, number> = { small: 250, large: 450 };

/* ---------- Ambulance ---------- */

export type VanType = 'basic' | 'oxygen' | 'icu' | 'transfer';
export const VANS: Record<VanType, { name: T2; line: T2; base: number; perKm: number; art: string }> = {
  basic: { name: ['Basic', 'बेसिक'], line: ['Stretcher, first aid', 'स्ट्रेचर, प्राथमिक इलाज'], base: 1200, perKm: 20, art: 'ambulance' },
  oxygen: { name: ['With oxygen', 'ऑक्सीजन वाली'], line: ['Oxygen on the way', 'रास्ते में ऑक्सीजन'], base: 1800, perKm: 25, art: 'cylinder' },
  icu: { name: ['ICU van', 'आईसीयू वैन'], line: ['Ventilator, monitor, nurse', 'वेंटिलेटर, मॉनिटर, नर्स'], base: 4500, perKm: 45, art: 'ventilator' },
  transfer: { name: ['Planned trip', 'तय समय पर'], line: ['Discharge, dialysis, tests', 'छुट्टी, डायलिसिस, जाँच'], base: 900, perKm: 18, art: 'wheelchair' },
};
export const FREE_KM = 10;

/* ---------- The shop ---------- */

export const SHOP = {
  name: ['City Health Care Solution', 'सिटी हेल्थ केयर सॉल्यूशन'] as T2,
  line: ['Care at home, comfort at heart', 'अस्पताल जैसी सुविधा आपके घर पर'] as T2,
  phones: ['8899438858', '9772999580'] as const,
  address: ['Shop No. 1A, 35/118, Namner Chauraha, near S.R. Hospital, Agra 282001', 'दुकान नं. 1A, 35/118, नामनेर चौराहा, एस.आर. हॉस्पिटल के पास, आगरा 282001'] as T2,
  maps: 'https://www.google.com/maps/search/?api=1&query=City+Health+Care+Solution+Namner+Chauraha+Agra+282001',
};
