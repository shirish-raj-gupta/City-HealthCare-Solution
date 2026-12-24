import { useState } from 'react';
import { AUTOS, INCOME, STAFF, TEAM } from '../data/seed';
import { act, useStore } from '../data/store';
import type { State } from '../data/store';
import { cheer } from '../lib/device';
import { ago, day, days, rupee } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { jobs } from '../logic/jobs';
import { dueThisWeek, onDuty, stock, sum, unitLabel } from '../logic/rules';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';
import { Bar, Field, Say, Screen, Section, Sheet, Switch } from '../ui/kit';
import { List, Listen, Row } from '../ui/parts';
import { TabHead } from '../ui/shell';

/** The rest of the shop, each line saying how it stands. */
export function More() {
  const L = useL();
  const s = useStore();
  const late = sum(s.dues.filter((d) => d.paid === undefined && d.day < 0));
  const c = stock(s.units, s.rentals);
  const open = s.care.filter((x) => !x.staff).length;
  const on = STAFF.filter((id) => onDuty(s.care, id, 0)).length;
  const soon = s.units.filter((u) => !u.service && u.nextService <= 7).length;
  const autos = AUTOS.filter((a) => s.autos[a.id]).length;
  const groups: { name: T2; rows: { to: string; i: IconName; tone: 'blue' | 'plum' | 'navy' | 'amber'; title: T2; sub: T2 }[] }[] = [
    {
      name: ['Money', 'पैसे'],
      rows: [
        { to: '/owner/payments', i: 'rupee', tone: 'blue', title: ['Payments', 'पैसे लेना'], sub: [`${rupee(sum(dueThisWeek(s.dues)))} this week${late ? `, ${rupee(late)} is late` : ''}`, `इस हफ़्ते ${rupee(sum(dueThisWeek(s.dues)))}${late ? `, ${rupee(late)} लेट` : ''}`] },
        { to: '/owner/reports', i: 'chart', tone: 'blue', title: ['Reports', 'रिपोर्ट'], sub: [`${rupee(INCOME[INCOME.length - 1]!)} last month`, `पिछले महीने ${rupee(INCOME[INCOME.length - 1]!)}`] },
      ],
    },
    {
      name: ['People', 'लोग'],
      rows: [
        { to: '/owner/roster', i: 'calendar', tone: 'plum', title: ['Duty roster', 'ड्यूटी चार्ट'], sub: open ? [`${on} on duty, ${open} still to choose`, `${on} ड्यूटी पर, ${open} चुनना बाकी`] : [`${on} on duty today`, `आज ${on} ड्यूटी पर`] },
        { to: '/owner/access', i: 'key', tone: 'plum', title: ['Staff access', 'स्टाफ़ का ऐप'], sub: [`${STAFF.length - s.blocked.length} people can open the app`, `${STAFF.length - s.blocked.length} लोग ऐप खोल सकते हैं`] },
      ],
    },
    {
      name: ['Machines', 'मशीनें'],
      rows: [
        { to: '/owner/service', i: 'wrench', tone: 'amber', title: ['Service log', 'सर्विस'], sub: [`${c.service} in service, ${soon} due this week`, `${c.service} सर्विस में, ${soon} इस हफ़्ते`] },
        { to: '/owner/stickers', i: 'qr', tone: 'blue', title: ['QR stickers', 'QR स्टिकर'], sub: [`${c.total} machines, ready to print`, `${c.total} मशीनें, छापने को तैयार`] },
      ],
    },
    {
      name: ['The app', 'ऐप'],
      rows: [
        { to: '/owner/automations', i: 'zap', tone: 'navy', title: ['Automations', 'अपने आप होने वाले काम'], sub: [`${autos} of ${AUTOS.length} are on`, `${AUTOS.length} में से ${autos} चालू`] },
        { to: '/ask', i: 'chat', tone: 'navy', title: ['Saathi, the assistant', 'साथी से पूछें'], sub: ['Ask about stock, money or staff', 'स्टॉक, पैसे या स्टाफ़ के बारे में पूछें'] },
      ],
    },
  ];
  return (
    <Screen>
      <TabHead tone="navy" title={L('Run the shop', 'दुकान चलाएँ')} sub={L('Money, people, machines and the app itself.', 'पैसे, लोग, मशीनें और ऐप।')} />
      {groups.map((g) => <Section key={g.name[0]} title={L(...g.name)}><List>{g.rows.map((r) => <Row key={r.to} i={r.i} tone={r.tone} to={r.to} title={L(...r.title)} sub={L(...r.sub)} />)}</List></Section>)}
    </Screen>
  );
}

/* ---------- Automations ---------- */

/** The day in five lines, made from what is in the app right now. */
function summary(s: State): T2[] {
  const c = stock(s.units, s.rentals);
  const got = sum(s.dues.filter((d) => d.paid === 0));
  const next = jobs(s).filter((j) => j.day === 1);
  const names = (i: 0 | 1) => STAFF.filter((id) => onDuty(s.care, id, 0)).map((id) => TEAM[id].name[i]).join(', ');
  return [
    [`${rupee(got)} came in today.`, `आज ${rupee(got)} आए।`],
    [`${rupee(sum(dueThisWeek(s.dues)))} is still to collect this week.`, `इस हफ़्ते ${rupee(sum(dueThisWeek(s.dues)))} लेने बाकी हैं।`],
    [`${c.out} of ${c.total} machines are out${c.late ? `, ${c.late} late` : ', none late'}.`, `${c.total} में से ${c.out} मशीनें बाहर हैं${c.late ? `, ${c.late} लेट` : ', कोई लेट नहीं'}।`],
    next.length ? [`Tomorrow: ${next.length} ${next.length === 1 ? 'stop' : 'stops'}, the first in ${next[0]!.area}.`, `कल ${next.length} पड़ाव।`] : ['Nothing is planned for tomorrow yet.', 'कल के लिए अभी कुछ तय नहीं।'],
    names(0) ? [`On duty in homes: ${names(0)}.`, `घरों में ड्यूटी पर: ${names(1)}।`] : ['Nobody is on duty in a home.', 'घरों में कोई ड्यूटी पर नहीं।'],
  ];
}

export function Automations() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const [all, setAll] = useState(false);
  const [tonight, setTonight] = useState(false);
  const on = AUTOS.filter((a) => s.autos[a.id]).length;
  const lines = summary(s);
  return (
    <Screen>
      <Field tone="navy" beats={[0.2, 0.5, 0.8]}><Bar title={L('Automations', 'अपने आप होने वाले काम')} sub={L(`${on} of ${AUTOS.length} are on`, `${AUTOS.length} में से ${on} चालू`)} /></Field>
      <Section title={L('Sent for you', 'आपकी तरफ़ से भेजा')}>
        {s.sent.length ? (
          <ol className="overflow-hidden rounded-tile bg-white">
            {(all ? s.sent : s.sent.slice(0, 3)).map((x) => (
              <li key={x.id} className="flex items-start gap-3 p-3.5 not-first:border-t not-first:border-line">
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-tint text-green"><Icon i={(AUTOS.find((a) => a.id === x.auto)?.icon ?? 'chat') as IconName} size={21} /></span>
                <div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-2"><span className="t-h3">{L(...x.to)}</span><span className="t-xs flex-none text-soft">{ago(x.at, lang)}</span></p><p className="leading-snug">{L(...x.text)}</p></div>
              </li>
            ))}
          </ol>
        ) : <p className="text-soft">{L('Nothing sent yet today.', 'आज अभी कुछ नहीं भेजा।')}</p>}
        {s.sent.length > 3 && <button type="button" aria-expanded={all} className="mt-1 min-h-12 w-full cursor-pointer font-semibold text-blue-deep" onClick={() => setAll(!all)}>{all ? L('Show less', 'कम दिखाएँ') : L(`${s.sent.length - 3} more`, `${s.sent.length - 3} और`)}</button>}
        <p className="t-sm mt-2 text-soft">{L('In this demo messages only show here. The real app sends them on WhatsApp.', 'डेमो में संदेश सिर्फ़ यहाँ दिखते हैं। असली ऐप इन्हें व्हाट्सऐप पर भेजेगा।')}</p>
      </Section>
      <Section title={L('What runs by itself', 'क्या-क्या अपने आप होता है')}>
        <ul className="overflow-hidden rounded-tile bg-white">
          {AUTOS.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5 pr-1.5 pl-3.5 not-first:border-t not-first:border-line">
              <Icon i={a.icon as IconName} size={23} className={s.autos[a.id] ? 'text-blue' : 'text-[#8b98c4]'} />
              <div className="min-w-0 flex-1"><p className="t-h3">{L(...a.name)}</p><p className="t-sm text-soft">{L(...a.does)}</p>{a.id === 'nine' && <button type="button" className="-mb-1 min-h-11 cursor-pointer font-semibold text-blue-deep" onClick={() => setTonight(true)}>{L('See tonight’s', 'आज रात का देखें')}</button>}</div>
              <Switch on={!!s.autos[a.id]} onFlip={() => act.toggleAuto(a.id)} label={L(...a.name)} />
            </li>
          ))}
        </ul>
      </Section>
      <Sheet open={tonight} onClose={() => setTonight(false)} title={L('Today in five lines', 'आज का दिन, पाँच लाइन में')}>
        <ol className="rounded-tile bg-white px-4 py-1.5">{lines.map((x) => <li key={x[0]} className="py-3 text-[1.0625rem] leading-snug not-first:border-t not-first:border-line">{L(...x)}</li>)}</ol>
        <div className="mt-3"><Listen text={lines.map((x) => L(...x)).join(' ')} /></div>
      </Sheet>
    </Screen>
  );
}

/* ---------- Service ---------- */

export function Service() {
  const L = useL();
  const units = useStore((s) => s.units);
  const now = units.filter((u) => u.service);
  const next = units.filter((u) => !u.service && u.nextService <= 30).sort((a, b) => a.nextService - b.nextService);
  const cleaning = (id: string) => units.find((u) => u.id === id)!.service![0].startsWith('Cleaning');
  return (
    <Screen>
      <Field tone="navy"><Bar title={L('Service log', 'सर्विस')} sub={L(`${now.length} in service, ${next.filter((u) => u.nextService <= 7).length} due this week`, `${now.length} सर्विस में, ${next.filter((u) => u.nextService <= 7).length} इस हफ़्ते`)} /></Field>
      <Section title={L('Not ready to rent', 'अभी किराए के लिए तैयार नहीं')}>
        {now.length ? <List>{now.map((u) => <Row key={u.id} art={u.kind} to={`/owner/unit/${u.id}`} title={L(...unitLabel(u.id))} sub={L(...u.service!)} trail={cleaning(u.id) ? <span className="btn btn-sm btn-tint pointer-events-none px-3.5">{L('Clean', 'सफ़ाई')}</span> : <button type="button" className="btn btn-sm btn-tint relative z-10 flex-none px-3.5" onClick={() => { act.ready(u.id, true); cheer(); }}>{L('Done', 'हो गई')}</button>} />)}</List> : <Say id="clean" title={L('Every machine is ready', 'हर मशीन तैयार है')} />}
      </Section>
      <Section title={L('Due next', 'अगली बारी')}>
        <List>
          {next.map((u) => (
            <Row key={u.id} art={u.kind} to={`/owner/unit/${u.id}`} title={L(...unitLabel(u.id))} sub={L(...u.serviceWork)} trail={<span className={`flex-none text-right ${u.nextService <= 2 ? 'font-bold text-red-deep' : ''}`}><span className="block font-semibold">{L(u.nextService <= 1 ? day(u.nextService, 'en') : `In ${days(u.nextService)[0]}`, u.nextService <= 1 ? day(u.nextService, 'hi') : `${days(u.nextService)[1]} में`)}</span></span>} />
          ))}
        </List>
        <p className="t-sm mt-2.5 text-soft">{L('You get a warning two days before each one.', 'हर सर्विस से दो दिन पहले याद दिलाया जाता है।')}</p>
      </Section>
    </Screen>
  );
}
