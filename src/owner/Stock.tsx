import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { KINDS, MACHINES } from '../data/catalog';
import type { KindId } from '../data/catalog';
import { act, monthPrice, useStore } from '../data/store';
import { cheer, native, tap } from '../lib/device';
import { low, rupee } from '../lib/format';
import { useL } from '../lib/i18n';
import { planPrice, stock } from '../logic/rules';
import type { UnitState } from '../logic/rules';
import { Sticker } from '../team/Unit';
import { STATE, STATES, Units } from '../ui/Units';
import { Icon } from '../ui/icons';
import { Bar, Choose, Field, Go, Notice, Photo, Screen, Section, Sheet, Stepper, Still } from '../ui/kit';
import { List, Row } from '../ui/parts';
import { TabHead } from '../ui/shell';

/** Every machine the shop owns, as numbered blocks coloured by where they are. */
export function Stock() {
  const L = useL();
  const s = useStore();
  const [params] = useSearchParams();
  const first = params.get('kind') as KindId | null;
  const [only, setOnly] = useState<UnitState>();
  const [edit, setEdit] = useState<KindId>();
  const c = stock(s.units, s.rentals);
  const own = KINDS.filter((k) => s.units.some((u) => u.kind === k)).sort((a, b) => Number(b === first) - Number(a === first));
  const other = KINDS.filter((k) => !own.includes(k));
  const count: Record<UnitState, number> = { out: c.out - c.today - c.late, today: c.today, late: c.late, free: c.free, service: c.service };
  return (
    <Screen>
      <TabHead tone="navy" title={L('Stock and prices', 'स्टॉक और दाम')} sub={L(`${c.free} of ${c.total} machines are free to rent now.`, `${c.total} में से ${c.free} मशीनें अभी ख़ाली हैं।`)} />
      <div role="group" aria-label={L('Show only', 'सिर्फ़ ये दिखाएँ')} className="flex flex-wrap gap-2 px-4">
        {STATES.map((x) => (
          <button key={x} type="button" aria-pressed={only === x} className="chip px-2.5" onClick={() => { tap(); setOnly(only === x ? undefined : x); }}>
            <span className={`grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-[0.9375rem] font-bold tabular-nums ${STATE[x].look}`}>{count[x]}</span>{L(...STATE[x].name)}
          </button>
        ))}
      </div>
      {own.map((k) => {
        const st = stock(s.units, s.rentals, k);
        const m = MACHINES[k];
        return (
          <section key={k} className="mt-7 px-4" aria-label={L(...m.name)}>
            <div className="mb-2 flex items-center gap-3">
              <Still id={k} className="size-15 flex-none" />
              <div className="min-w-0 flex-1"><h2 className="t-h2">{L(...m.name)}</h2><p className={`t-sm ${st.free > 1 ? 'text-soft' : 'font-semibold text-amber'}`}>{st.free ? L(`${st.free} of ${st.total} free`, `${st.total} में से ${st.free} ख़ाली`) : L('None free', 'कोई ख़ाली नहीं')}</p></div>
              <button type="button" className="btn btn-sm btn-tint flex-none px-3.5" aria-label={L(`Change price, photo or number of ${m.name[0]}`, `${m.name[1]} का दाम, फ़ोटो या गिनती बदलें`)} onClick={() => setEdit(k)}><Icon i="pen" size={18} />{rupee(monthPrice(s, k, m.options[0]!.id))}</button>
            </div>
            <Units kind={k} only={only} />
          </section>
        );
      })}
      <Section title={L('From partner shops', 'पार्टनर दुकानों से')}>
        <p className="-mt-1 mb-2.5 text-soft">{L('You do not keep these. When a family books one, it comes from a partner.', 'ये आपके पास नहीं हैं। बुकिंग आने पर पार्टनर से आती हैं।')}</p>
        <List>{other.map((k) => { const p = monthPrice(s, k, MACHINES[k].options[0]!.id); return <Row key={k} art={k} title={L(...MACHINES[k].name)} sub={p ? L(`${rupee(p)} a month`, `${rupee(p)} महीना`) : L('Price on request', 'दाम पूछने पर')} onTap={() => setEdit(k)} />; })}</List>
      </Section>
      <Section><Go to="/owner/stickers" className="btn btn-white w-full"><Icon i="qr" size={21} />{L('QR stickers for every machine', 'हर मशीन के QR स्टिकर')}</Go></Section>
      <KindSheet kind={edit} onClose={() => setEdit(undefined)} />
    </Screen>
  );
}

function KindSheet({ kind, onClose }: { kind?: KindId; onClose: () => void }) {
  const L = useL();
  const s = useStore();
  const [pick, setPick] = useState('');
  const m = kind && MACHINES[kind];
  const option = m?.options.find((o) => o.id === pick) ?? m?.options[0];
  const no = Math.max(0, ...s.units.filter((u) => u.kind === kind).map((u) => u.no)) + 1;
  return (
    <Sheet open={!!kind} onClose={onClose} title={m && L(...m.name)}>
      {kind && m && option && (
        <div className="space-y-6">
          {!m.enquire && (
            <div>
              <h3 className="mb-2 font-semibold">{L('Rent for a month', 'एक महीने का किराया')}</h3>
              <ul className="overflow-hidden rounded-tile bg-white">
                {m.options.map((o) => {
                  const p = monthPrice(s, kind, o.id);
                  return (
                    <li key={o.id} className="px-4 py-3 not-first:border-t not-first:border-line">
                      <div className="flex items-center justify-between gap-2"><span className="leading-snug font-semibold">{L(...(m.options.length > 1 ? o.name : m.name))}</span><Stepper label={L(...o.name)} value={p / 100} min={1} max={500} onChange={(n) => act.price(kind, o.id, n * 100)} text={rupee(p)} /></div>
                      <p className="t-sm text-soft">{L(`7 days ${rupee(planPrice(p, 'd7'))}, 15 days ${rupee(planPrice(p, 'd15'))}, 3 months ${rupee(planPrice(p, 'm3'))}`, `7 दिन ${rupee(planPrice(p, 'd7'))}, 15 दिन ${rupee(planPrice(p, 'd15'))}, 3 महीने ${rupee(planPrice(p, 'm3'))}`)}</p>
                    </li>
                  );
                })}
              </ul>
              <p className="t-sm mt-2 text-soft">{L('Families see the new price at once. Rentals already running keep the old one.', 'नया दाम परिवारों को तुरंत दिखता है। चल रहे किराए पुराने दाम पर रहते हैं।')}</p>
            </div>
          )}
          <div>
            <h3 className="mb-2 font-semibold">{L('Photo of your own machine', 'आपकी मशीन की फ़ोटो')}</h3>
            <Photo value={s.photos[kind]} onPhoto={(d) => act.photo(kind, d)} label={L('Take or choose a photo', 'फ़ोटो लें या चुनें')} hint={L('Families see it beside the 3D picture', 'परिवारों को 3D तस्वीर के साथ दिखेगी')} sample={m.name[0]} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold">{L('Bought another one?', 'एक और ख़रीदी?')}</h3>
            {m.options.length > 1 && <div className="mb-2"><Choose label={L('Which one', 'कौन सी')} value={option.id} onPick={setPick} items={m.options.map((o) => ({ v: o.id, name: L(...o.short) }))} /></div>}
            <button type="button" className="btn btn-navy w-full" onClick={() => { act.addUnit(kind, option.id); cheer(); onClose(); }}><Icon i="plus" size={20} />{L(`Add ${low(m.tag[0])} no. ${no}`, `${m.tag[1]} नं. ${no} जोड़ें`)}</button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/* ---------- Stickers to print ---------- */

export function Stickers() {
  const L = useL();
  const units = useStore((s) => s.units);
  const [kind, setKind] = useState<KindId>();
  const list = units.filter((u) => !kind || u.kind === kind);
  return (
    <Screen foot={native ? undefined : <button type="button" className="btn btn-navy w-full" onClick={() => window.print()}><Icon i="print" size={21} />{L(`Print ${list.length} stickers`, `${list.length} स्टिकर छापें`)}</button>}>
      <Field tone="navy"><Bar title={L('QR stickers', 'QR स्टिकर')} sub={L('Stick one on every machine', 'हर मशीन पर एक चिपकाएँ')} /></Field>
      <div className="scroll-x gap-2 px-4 pb-1 print:hidden">
        <button type="button" className="chip" aria-pressed={!kind} onClick={() => setKind(undefined)}>{L('All', 'सभी')} {units.length}</button>
        {KINDS.filter((k) => units.some((u) => u.kind === k)).map((k) => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{L(...MACHINES[k].tag)} {units.filter((u) => u.kind === k).length}</button>)}
      </div>
      {native && <Section><Notice i="print">{L('To print, open the app’s web link on a computer and come to this page.', 'छापने के लिए ऐप का वेब लिंक कंप्यूटर पर खोलें और इसी पेज पर आएँ।')}</Notice></Section>}
      <ul className="stickers mt-3 grid gap-2.5 px-4">{list.map((u) => <li key={u.id}><Sticker id={u.id} /></li>)}</ul>
    </Screen>
  );
}
