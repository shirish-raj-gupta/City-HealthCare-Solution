import { useL } from '../lib/i18n';

const BLUE = 'M62 364A300 300 0 1 1 62 736 273 273 0 1 0 62 364Z';
const PLUM = 'M447 413A226 226 0 1 0 447 675 197 197 0 1 1 447 413Z';

/** The shop's mark: red cross with a plum leaf, inside a blue and a plum crescent. */
export function Mark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 230 640 640" className={className} aria-hidden>
      <path d={BLUE} fill="#0556C9" />
      <path d={PLUM} fill="#530457" />
      <g fill="#C3141B">
        <rect x="256" y="410" width="88" height="262" rx="12" />
        <rect x="163" y="497" width="274" height="83" rx="12" />
      </g>
      <path d="M213 605C290 620 330 668 313 732 250 716 204 672 213 605Z" fill="#530457" stroke="#fff" strokeWidth="12" strokeLinejoin="round" />
      <path d="M246 641 299 713" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}

/** The two crescents alone, turning. Used while the assistant listens or thinks. */
export function Crescents({ size = 40, busy, tone, className = '' }: { size?: number; busy?: boolean; tone?: string; className?: string }) {
  const spin = (s: number, back?: boolean) => ({ transformBox: 'view-box' as const, transformOrigin: '300px 550px', animation: busy ? `orbit ${s}s linear infinite ${back ? 'reverse' : ''}` : undefined });
  return (
    <svg width={size} height={size} viewBox="-12 230 640 640" className={className} aria-hidden>
      <path d={BLUE} fill={tone ?? '#0556C9'} style={spin(1.7)} />
      <path d={PLUM} fill={tone ?? '#7A1C80'} style={spin(1.1, true)} />
    </svg>
  );
}

export function Wordmark({ light }: { light?: boolean }) {
  const L = useL();
  return (
    <span className="font-extrabold leading-[1.02] tracking-tight [font-stretch:88%]">
      <span className={light ? 'text-white' : 'text-red'}>{L('City', 'सिटी')}</span> <span className={light ? 'text-white' : 'text-blue'}>{L('Health Care', 'हेल्थ केयर')}</span>{' '}
      <span className={light ? 'text-white' : 'text-plum'}>{L('Solution', 'सॉल्यूशन')}</span>
    </span>
  );
}
