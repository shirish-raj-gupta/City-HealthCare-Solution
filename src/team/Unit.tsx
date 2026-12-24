import { useState } from 'react';
import { useParams } from 'react-router';
import { renderSVG } from 'uqr';
import { AREAS } from '../data/agra';
import { MACHINES, SHOP, optionOf } from '../data/catalog';
import type { KindId } from '../data/catalog';
import { act, useStore } from '../data/store';
import type { Unit } from '../data/types';
import { cheer, tap, thud } from '../lib/device';
import { day, days, onDay } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { holder, spent, unitLabel, unitState } from '../logic/rules';
import { Pulse } from '../ui/Pulse';
import { STATE } from '../ui/Units';
import { Icon } from '../ui/icons';
import { Bar, Field, Go, Notice, Say, Screen, Section, Sheet, Still, Sure, Tag, useGo } from '../ui/kit';
import { Facts, List, Reach, Row, Select } from '../ui/parts';
import { TabHead } from '../ui/shell';
import { ScanBox } from './Job';

const cleaning = (u: Unit) => u.service?.[0].startsWith('Cleaning');

/* ---------- Scan ---------- */

export function Scan() {
  const L = useL();
  const { go } = useGo();
  const s = useStore();
  const [kind, setKind] = useState<KindId>('bipap');
  const [bad, setBad] = useState(false);
  const kinds = [...new Set(s.units.map((u) => u.kind))];
  const waiting = s.units.filter(cleaning);
  const open = (id: string) => {
    if (s.units.some((u) => u.id === id)) {
      cheer();
      return go(`/team/unit/${id}`);
    }
    thud();
    setBad(true);
  };
  return (
    <Screen>
      <TabHead tone="plum" beats={[0.5]} title={L('Scan a machine', 'मशीन स्कैन करें')} sub={L('See where it has been, clean it, or send it for service.', 'देखें कहाँ-कहाँ रही, साफ़ करें, या सर्विस में भेजें।')}>
        <Still id="sticker" eager className="mx-auto mt-1 h-44 w-56" />
      </TabHead>
      <Section>
        <div className="rounded-tile bg-white p-4">
          <ScanBox onRead={open} />
          <div className="mt-4"><Select<KindId> label={L('Or find it by number', 'या नंबर से ढूँढें')} value={kind} onPick={setKind} items={kinds.map((k) => ({ v: k, name: L(...MACHINES[k].name) }))} /></div>
          <ul className="mt-2.5 grid grid-cols-6 gap-1.5">{s.units.filter((u) => u.kind === kind).map((u) => <li key={u.id}><button type="button" aria-label={L(...unitLabel(u.id))} onClick={() => open(u.id)} className="grid aspect-square min-h-12 w-full cursor-pointer place-items-center rounded-xl bg-plum-tint text-[1.125rem] font-bold text-plum active:bg-plum active:text-white">{u.no}</button></li>)}</ul>
          {bad && <div className="mt-3"><Notice i="warn" tone="red">{L('That sticker is not in the shop’s list.', 'यह स्टिकर दुकान की सूची में नहीं है।')}</Notice></div>}
        </div>
      </Section>
      {waiting.length > 0 && <Section title={L('Waiting to be cleaned', 'सफ़ाई बाकी है')}><List>{waiting.map((u) => <Row key={u.id} art={u.kind} to={`/team/unit/${u.id}`} title={L(...unitLabel(u.id))} sub={L(`${u.checks.length} of 5 steps done`, `5 में से ${u.checks.length} क़दम पूरे`)} />)}</List></Section>}
    </Screen>
  );
}

/* ---------- One machine: where it is, where it has been ---------- */

const CLEAN: { id: string; t: T2 }[] = [
  { id: 'wipe', t: ['Wiped all over with sanitiser', 'पूरी मशीन सैनिटाइज़र से पोंछी'] },
  { id: 'filter', t: ['Filter, mask or cover changed', 'फ़िल्टर, मास्क या कवर बदला'] },
  { id: 'run', t: ['Ran for five minutes, no strange noise', 'पाँच मिनट चलाई, कोई अजीब आवाज़ नहीं'] },
  { id: 'parts', t: ['Every part is in the bag', 'सारे हिस्से थैले में हैं'] },
  { id: 'pack', t: ['Packed and kept ready', 'पैक करके रख दी'] },
];

export function UnitPage() {
  const { id = '' } = useParams();
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const owner = s.mode === 'owner';
  const [open, setOpen] = useState<'sticker'>();
  const u = s.units.find((x) => x.id === id);
  if (!u) return <Screen><Field tone={owner ? 'navy' : 'plum'}><Bar title={L('Machine', 'मशीन')} /></Field><Say id="sticker" title={L('No machine with this number', 'इस नंबर की मशीन नहीं है')} action={<Go to={owner ? '/owner/stock' : '/team/scan'} how="tab" className="btn btn-navy w-full">{L('See all machines', 'सारी मशीनें देखें')}</Go>} /></Screen>;
  const st = unitState(u, s.rentals);
  const r = holder(s.rentals, id);
  const m = MACHINES[u.kind];
  const opt = optionOf(u.kind, u.option);
  const name = unitLabel(id);
  const dirty = cleaning(u);
  const all = CLEAN.every((c) => u.checks.includes(c.id));
  const headline: T2 = r
    ? st === 'late' ? [`${days(-r.end)[0]} late`, `${days(-r.end)[1]} लेट`] : st === 'today' ? ['Comes back today', 'आज लौटेगी'] : r.status === 'here' ? ['With a family', 'परिवार के पास'] : r.status === 'pickup' ? ['Coming back', 'वापस आ रही है'] : ['Going out', 'जा रही है']
    : dirty ? ['Needs cleaning', 'सफ़ाई बाकी है'] : u.service ? ['In service', 'सर्विस में'] : ['Free, in the shop', 'दुकान में, ख़ाली'];
  return (
    <Screen
      foot={
        dirty ? <button type="button" disabled={!all} className="btn btn-green w-full" onClick={() => { act.ready(id); cheer(); }}><Icon i="clean" size={21} />{all ? L('Ready for the next patient', 'अगले मरीज़ के लिए तैयार') : L(`${CLEAN.length - u.checks.length} steps left`, `${CLEAN.length - u.checks.length} क़दम बाकी`)}</button>
        : u.service ? <button type="button" className="btn btn-green w-full" onClick={() => { act.ready(id, true); cheer(); }}><Icon i="done" size={21} />{L('Service done, ready to rent', 'सर्विस हो गई, किराए के लिए तैयार')}</button>
        : undefined
      }
    >
      <Field tone={owner ? 'navy' : 'plum'} beats={[st === 'late' ? 0.95 : 0.86]}>
        <Bar title={L(...name)} sub={L(...(opt.full ?? (m.options.length > 1 ? [`${m.name[0]}, ${opt.short[0]}`, `${m.name[1]}, ${opt.short[1]}`] as T2 : m.name)))} trail={<button type="button" className="icon-btn" aria-label={L('Show its sticker', 'इसका स्टिकर देखें')} onClick={() => setOpen('sticker')}><Icon i="qr" size={23} /></button>} />
        <div className="flex items-center pl-5">
          <div className="min-w-0 flex-1"><p className="t-hero">{L(...headline)}</p>{r && <p className="mt-1.5 leading-snug">{L(...r.who)}<span className="block opacity-90">{L(r.area, AREAS[r.area][1])}, {r.end < 0 ? L(`was due ${day(r.end, 'en', false)}`, `${day(r.end, 'hi', false)} को लौटानी थी`) : L(`until ${onDay(r.end, 'en')}`, `${day(r.end, 'hi')} तक`)}</span></p>}{!r && u.service && <p className="mt-1.5 leading-snug">{L(...(dirty ? u.log[0]!.text : u.service))}</p>}</div>
          <Still id={u.kind} eager className="-my-1 size-36 flex-none" />
        </div>
        {r && <div className="px-5 pb-1"><Pulse p={spent(r)} tone="#fff" rest="rgb(255 255 255 / 0.4)" h={30} /></div>}
      </Field>

      {r && (
        <Section>
          <Reach who={r.who} text={L(`Hello, ${name[0]} ${r.end < 0 ? 'was due back' : 'is with you until'} ${day(r.end, 'en', false)}. Return or extend?`, `नमस्ते, ${name[1]} ${day(r.end, 'hi', false)} ${r.end < 0 ? 'को लौटानी थी' : 'तक आपके पास है'}। वापस या बढ़ाएँ?`)} />
          {owner && <Go to={`/owner/rentals/${r.id}`} className="btn btn-navy mt-2 w-full">{L('Extend, collect or remind', 'बढ़ाएँ, मँगाएँ या याद दिलाएँ')}</Go>}
        </Section>
      )}

      {dirty && (
        <Section title={L('Clean it for the next patient', 'अगले मरीज़ के लिए साफ़ करें')}>
          <ul className="overflow-hidden rounded-tile bg-white">
            {CLEAN.map((c) => {
              const on = u.checks.includes(c.id);
              return (
                <li key={c.id} className="not-first:border-t not-first:border-line">
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => { tap(); act.check(id, c.id); }} className="flex min-h-15 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left active:bg-blue-tint">
                    <span className={`grid size-8 flex-none place-items-center rounded-lg ${on ? 'bg-green text-white' : 'shadow-[inset_0_0_0_2px_#8b98c4]'}`}>{on && <Icon i="check" size={20} weight={3} live />}</span>
                    <span className={`leading-snug ${on ? 'text-soft' : 'font-semibold'}`}>{L(...c.t)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title={L('About this machine', 'इस मशीन के बारे में')}>
        <Facts rows={[[L('State', 'हाल'), <Tag key="s" tone={STATE[st].tone}>{L(...STATE[st].name)}</Tag>], [L('Last cleaned', 'आख़िरी सफ़ाई'), day(u.cleaned, lang)], [L('Next service', 'अगली सर्विस'), u.nextService <= 0 ? L('Now', 'अभी') : L(`In ${days(u.nextService)[0]}`, `${days(u.nextService)[1]} में`)], [L('What is due', 'क्या करना है'), L(...u.serviceWork)], [L('Families helped', 'परिवारों के काम आई'), u.used]]} />
        {!r && !u.service && <button type="button" className="btn btn-white mt-2 w-full" onClick={() => act.toService(id)}><Icon i="wrench" size={20} />{L('Send for service', 'सर्विस में भेजें')}</button>}
      </Section>

      <Section title={L('Where it has been', 'कहाँ-कहाँ रही')}>
        <ol className="rounded-tile bg-white px-4 py-1.5">
          {u.log.slice(0, 8).map((x, i) => (
            <li key={i} className="flex gap-3.5 py-3 not-first:border-t not-first:border-line"><span className="t-sm w-22 flex-none pt-px text-soft">{day(x.day, lang)}</span><span className="leading-snug font-medium">{L(...x.text)}</span></li>
          ))}
        </ol>
      </Section>
      {!owner && r?.status === 'here' && <Section><Sure again={L('Tap again to send it for service', 'सर्विस में भेजने के लिए फिर छुएँ')} onDone={() => act.toService(id)}>{L('Something is wrong with it', 'इसमें दिक़्क़त है')}</Sure></Section>}

      <Sheet open={open === 'sticker'} onClose={() => setOpen(undefined)} title={L('Its sticker', 'इसका स्टिकर')}>
        <Sticker id={id} className="mx-auto max-w-72" />
        <p className="mt-4 text-center leading-snug text-soft">{L('Point the team’s scanner at this code to try it. All stickers can be printed from Stock.', 'आज़माने के लिए टीम का स्कैनर इस कोड पर दिखाएँ। सारे स्टिकर "स्टॉक" से छाप सकते हैं।')}</p>
      </Sheet>
    </Screen>
  );
}

/** What is stuck on every machine. */
export function Sticker({ id, className = '' }: { id: string; className?: string }) {
  const L = useL();
  return (
    <div className={`flex items-center gap-3.5 rounded-2xl bg-white p-3.5 text-navy shadow-[inset_0_0_0_2px_var(--color-navy)] ${className}`}>
      <div className="size-24 flex-none [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: renderSVG(`CHC:${id}`, { border: 0, blackColor: '#0b1f5c' }) }} />
      <div className="min-w-0 leading-tight"><p className="t-h2">{L(...unitLabel(id))}</p><p className="t-xs mt-1 font-bold text-red">{L(...SHOP.name)}</p><p className="t-xs mt-1">{L('24 hours', '24 घंटे')} {SHOP.phones[0]}</p></div>
    </div>
  );
}
