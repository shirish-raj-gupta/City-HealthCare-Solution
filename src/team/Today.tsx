import { TEAM } from '../data/seed';
import { act, itemName, useStore } from '../data/store';
import { AREAS } from '../data/agra';
import { onDay } from '../lib/format';
import { useL, useLang } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { jobs } from '../logic/jobs';
import { onDuty } from '../logic/rules';
import { DayLine, NextStop, Stop, beatsOf } from '../ui/Day';
import { Icon } from '../ui/icons';
import { Go, Say, Screen, Section } from '../ui/kit';
import { Face, List, Row } from '../ui/parts';
import { TabHead } from '../ui/shell';

export const CARERS = ['nurse', 'attendant', 'physio'];

/** The crew's day: the next stop, then everything after it. */
export function Today() {
  const L = useL();
  const lang = useLang();
  const s = useStore();
  const me = TEAM[s.staff];
  const all = jobs(s, s.staff);
  const [next, ...rest] = all;
  const today = all.filter((j) => j.day <= 0);
  const duty = onDuty(s.care, s.staff, 0);
  const done = s.rentals.filter((r) => r.staff === s.staff && ((r.status === 'here' && r.start === 0) || (r.status === 'done' && r.end === 0)));
  const n = today.length;
  const head: T2 = CARERS.includes(me.role) ? (duty ? ['You have a patient today', 'आज आपके पास मरीज़ है'] : ['No duty today', 'आज ड्यूटी नहीं है']) : n ? [`${n} ${n === 1 ? 'job' : 'jobs'} today`, `आज ${n} काम`] : all.length ? ['Nothing more today', 'आज और काम नहीं'] : ['All done', 'सब काम पूरे'];
  const sub: T2 = next ? [`${me.name[0]}, next is ${next.area}.`, `${me.name[1]}, अगला पड़ाव ${AREAS[next.area][1]}।`] : duty ? [`${me.name[0]}, you are with ${duty.who[0]}.`, `${me.name[1]}, आप ${duty.who[1]} के यहाँ हैं।`] : [`${me.name[0]}, new work shows here with a sound.`, `${me.name[1]}, नया काम आते ही यहाँ दिखेगा।`];
  return (
    <Screen>
      <TabHead tone="plum" title={L(...head)} sub={L(...sub)} beats={beatsOf(today)} />
      <DayLine />
      {duty && (
        <Section>
          <Go to="/team/duty" className="flex items-center gap-4 rounded-tile bg-white p-4 active:bg-plum-tint">
            <Face id={s.staff} className="size-16" />
            <span className="min-w-0 flex-1"><span className="t-h2 block">{L(...duty.who)}</span><span className="text-soft">{L(duty.area, AREAS[duty.area][1])}</span></span>
            <span className="btn btn-sm btn-plum">{L('Open', 'खोलें')}</span>
          </Go>
        </Section>
      )}
      {next && <Section><NextStop j={next} /></Section>}
      {rest.length > 0 && <Section title={L('After that', 'उसके बाद')}><List>{rest.map((j) => <Stop key={j.id} j={j} />)}</List></Section>}
      {!all.length && !duty && !done.length && (
        <Say id="truck" title={L('No jobs yet', 'अभी कोई काम नहीं')} action={<button type="button" className="btn btn-tint-plum w-full" onClick={() => act.as('rakesh')}><Icon i="person" size={20} />{L('See Rakesh’s day', 'राकेश का दिन देखें')}</button>}>{L('When the owner gives a job, it shows here at once.', 'मालिक काम देते ही यहाँ दिखेगा।')}</Say>
      )}
      {done.length > 0 && <Section title={L('Done today', 'आज पूरे हुए')}><List>{done.map((r) => <Row key={r.id} art={r.kind} title={L(...itemName(r))} sub={`${L(...r.who)}, ${r.status === 'done' ? L('collected', 'वापस लाए') : L(`until ${onDay(r.end, 'en')}`, `${onDay(r.end, lang)} तक`)}`} trail={<Icon i="done" className="text-green" live />} />)}</List></Section>}
    </Screen>
  );
}
