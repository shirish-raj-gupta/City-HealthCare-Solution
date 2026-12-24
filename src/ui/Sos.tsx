import { useState } from 'react';
import { SHOP } from '../data/catalog';
import { useStore } from '../data/store';
import { callLink, tap, whereAmI } from '../lib/device';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { Crescents } from './Logo';
import { Icon } from './icons';

const LINES: { n: string; name: T2; line: T2 }[] = [
  { n: '108', name: ['Free ambulance', 'मुफ़्त एम्बुलेंस'], line: ['Government, all of UP', 'सरकारी, पूरे यूपी में'] },
  { n: '112', name: ['Police and rescue', 'पुलिस और बचाव'], line: ['Any emergency', 'कोई भी इमरजेंसी'] },
  { n: SHOP.phones[0], name: ['Our shop', 'हमारी दुकान'], line: ['Our own vans, day and night', 'हमारी अपनी वैन, दिन-रात'] },
];

/** Numbers to call first. Each is a plain phone link, so they work without internet. */
export function Sos() {
  const L = useL();
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const send = async () => {
    tap();
    setBusy(true);
    const at = await whereAmI();
    setBusy(false);
    const text = L(`Need an ambulance now. ${s.address.line}, ${s.address.area}, Agra.${at ? ` ${at}` : ''}`, `अभी एम्बुलेंस चाहिए। ${s.address.line}, ${s.address.area}, आगरा।${at ? ` ${at}` : ''}`);
    location.href = `sms:+91${SHOP.phones[0]}?body=${encodeURIComponent(text)}`;
  };
  return (
    <div className="space-y-2">
      <a href={callLink('108')} className="flex min-h-20 items-center gap-4 rounded-tile bg-white px-4 text-red-deep active:bg-red-tint">
        <span className="grid size-13 flex-none place-items-center rounded-full bg-red text-white"><Icon i="phone" size={27} live /></span>
        <span className="min-w-0 flex-1 leading-tight"><span className="block text-[2rem] leading-none font-extrabold [font-stretch:86%]">{L('Call 108', '108 पर फ़ोन')}</span><span className="t-sm mt-1 block text-navy">{L(...LINES[0]!.name)}</span></span>
      </a>
      <div className="grid grid-cols-2 gap-2">
        {LINES.slice(1).map((x) => (
          <a key={x.n} href={callLink(x.n)} className="flex min-h-16 items-center gap-3 rounded-ctl bg-white px-3 text-red-deep active:bg-red-tint">
            <Icon i="phone" size={23} />
            <span className="min-w-0 leading-tight"><span className="t-h3 block">{x.n === '112' ? L('Call 112', '112 पर फ़ोन') : L('Call shop', 'दुकान को फ़ोन')}</span><span className="t-xs text-navy">{L(...x.name)}</span></span>
          </a>
        ))}
      </div>
      <button type="button" onClick={send} disabled={busy} className="btn w-full bg-white/16 text-white active:bg-white/28 disabled:bg-white/16 disabled:text-white">
        {busy ? <Crescents size={22} busy tone="#fff" /> : <Icon i="pin" size={21} />}
        {busy ? L('Finding where you are', 'आपकी जगह देख रहे हैं') : L('SMS my location to the shop', 'दुकान को मेरी जगह SMS करें')}
      </button>
    </div>
  );
}
