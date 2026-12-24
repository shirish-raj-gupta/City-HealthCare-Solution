import type { KindId } from '../data/catalog';
import { useStore } from '../data/store';
import { useL } from '../lib/i18n';
import type { T2 } from '../lib/i18n';
import { unitLabel, unitState } from '../logic/rules';
import type { UnitState } from '../logic/rules';
import { Icon } from './icons';
import type { IconName } from './icons';
import { Go } from './kit';

export const STATE: Record<UnitState, { name: T2; look: string; mark?: IconName; tone: 'blue' | 'green' | 'amber' | 'red' | 'navy' }> = {
  out: { name: ['Out', 'बाहर'], look: 'bg-blue text-white', tone: 'blue' },
  today: { name: ['Due today', 'आज लौटेगी'], look: 'bg-yellow text-navy', mark: 'clock', tone: 'amber' },
  late: { name: ['Late', 'लेट'], look: 'bg-red text-white', mark: 'alarm', tone: 'red' },
  free: { name: ['Free', 'ख़ाली'], look: 'bg-green-tint text-green', mark: 'check', tone: 'green' },
  service: { name: ['In service', 'सर्विस में'], look: 'bg-line text-soft', mark: 'wrench', tone: 'navy' },
};
export const STATES = Object.keys(STATE) as UnitState[];

/** Every machine of one kind as numbered blocks, like seats on a chart. */
export function Units({ kind, only }: { kind: KindId; only?: UnitState }) {
  const L = useL();
  const units = useStore((s) => s.units);
  const rentals = useStore((s) => s.rentals);
  return (
    <ul className="grid grid-cols-6 gap-1.5">
      {units.filter((u) => u.kind === kind).map((u) => {
        const st = unitState(u, rentals);
        const { look, mark, name } = STATE[st];
        return (
          <li key={u.id}>
            <Go to={`/owner/unit/${u.id}`} aria-label={`${L(...unitLabel(u.id))}, ${L(...name)}`} className={`relative grid aspect-square min-h-12 w-full place-items-center rounded-xl text-[1.125rem] font-bold transition-opacity active:scale-95 ${look} ${only && only !== st ? 'opacity-25' : ''}`}>
              {u.no}
              {mark && <Icon i={mark} size={12} weight={2.8} className="absolute top-1 right-1" />}
            </Go>
          </li>
        );
      })}
    </ul>
  );
}
