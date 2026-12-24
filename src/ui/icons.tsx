import { createElement } from 'react';
import * as iAlarmClock from 'lucide-react/icons/alarm-clock';
import * as iAmbulance from 'lucide-react/icons/ambulance';
import * as iArrowLeft from 'lucide-react/icons/arrow-left';
import * as iArrowRight from 'lucide-react/icons/arrow-right';
import * as iAudioLines from 'lucide-react/icons/audio-lines';
import * as iBedDouble from 'lucide-react/icons/bed-double';
import * as iBell from 'lucide-react/icons/bell';
import * as iBoxes from 'lucide-react/icons/boxes';
import * as iBuilding2 from 'lucide-react/icons/building-complex';
import * as iCalendarCheck from 'lucide-react/icons/calendar-check';
import * as iCalendarDays from 'lucide-react/icons/calendar-days';
import * as iCamera from 'lucide-react/icons/camera';
import * as iChartColumn from 'lucide-react/icons/chart-column';
import * as iCheck from 'lucide-react/icons/check';
import * as iChevronDown from 'lucide-react/icons/chevron-down';
import * as iChevronRight from 'lucide-react/icons/chevron-right';
import * as iCircleCheck from 'lucide-react/icons/circle-check';
import * as iClock from 'lucide-react/icons/clock';
import * as iContact from 'lucide-react/icons/contact';
import * as iDoorOpen from 'lucide-react/icons/door-open';
import * as iDroplets from 'lucide-react/icons/droplets';
import * as iFileText from 'lucide-react/icons/file-text';
import * as iFrown from 'lucide-react/icons/face-slightly-frowning';
import * as iGauge from 'lucide-react/icons/gauge';
import * as iHandHeart from 'lucide-react/icons/hand-heart';
import * as iHeartPulse from 'lucide-react/icons/heart-pulse';
import * as iHistory from 'lucide-react/icons/rotate-ccw-clock';
import * as iHospital from 'lucide-react/icons/hospital';
import * as iHouse from 'lucide-react/icons/house';
import * as iIdCard from 'lucide-react/icons/id-card';
import * as iImage from 'lucide-react/icons/image';
import * as iIndianRupee from 'lucide-react/icons/indian-rupee';
import * as iInfo from 'lucide-react/icons/info';
import * as iKeyRound from 'lucide-react/icons/key-round';
import * as iLanguages from 'lucide-react/icons/languages';
import * as iLayoutGrid from 'lucide-react/icons/layout-grid';
import * as iListChecks from 'lucide-react/icons/list-checks';
import * as iLoaderCircle from 'lucide-react/icons/loader-circle';
import * as iLock from 'lucide-react/icons/lock';
import * as iLockOpen from 'lucide-react/icons/lock-open';
import * as iMap from 'lucide-react/icons/map';
import * as iMapPin from 'lucide-react/icons/map-pin';
import * as iMeh from 'lucide-react/icons/face-neutral';
import * as iMessageCircle from 'lucide-react/icons/message-circle';
import * as iMic from 'lucide-react/icons/mic';
import * as iMinus from 'lucide-react/icons/minus';
import * as iMoon from 'lucide-react/icons/moon';
import * as iNavigation from 'lucide-react/icons/navigation';
import * as iNotebookPen from 'lucide-react/icons/notebook-pen';
import * as iPenLine from 'lucide-react/icons/pen-line';
import * as iPersonStanding from 'lucide-react/icons/person-arms-spread';
import * as iPhone from 'lucide-react/icons/phone';
import * as iPhoneCall from 'lucide-react/icons/phone-call';
import * as iPill from 'lucide-react/icons/pill';
import * as iPlay from 'lucide-react/icons/play';
import * as iPlus from 'lucide-react/icons/plus';
import * as iPrinter from 'lucide-react/icons/printer';
import * as iQrCode from 'lucide-react/icons/qr-code';
import * as iReceiptIndianRupee from 'lucide-react/icons/receipt-indian-rupee';
import * as iRefreshCw from 'lucide-react/icons/refresh-cw';
import * as iRepeat from 'lucide-react/icons/repeat';
import * as iRotate3d from 'lucide-react/icons/rotate-3d';
import * as iRoute from 'lucide-react/icons/route';
import * as iScanLine from 'lucide-react/icons/scan-line';
import * as iSearch from 'lucide-react/icons/search';
import * as iSend from 'lucide-react/icons/send';
import * as iSettings from 'lucide-react/icons/settings';
import * as iShare2 from 'lucide-react/icons/share-2';
import * as iShieldCheck from 'lucide-react/icons/shield-check';
import * as iSiren from 'lucide-react/icons/siren';
import * as iSmile from 'lucide-react/icons/face-slightly-smiling';
import * as iSparkles from 'lucide-react/icons/sparkles';
import * as iSquare from 'lucide-react/icons/square';
import * as iStar from 'lucide-react/icons/star';
import * as iStore from 'lucide-react/icons/store';
import * as iSun from 'lucide-react/icons/sun';
import * as iTag from 'lucide-react/icons/tag';
import * as iTestTube from 'lucide-react/icons/test-tube';
import * as iThermometer from 'lucide-react/icons/thermometer';
import * as iTrash2 from 'lucide-react/icons/trash';
import * as iTriangleAlert from 'lucide-react/icons/triangle-exclamation-point';
import * as iTruck from 'lucide-react/icons/truck';
import * as iUndo2 from 'lucide-react/icons/undo-2';
import * as iUpload from 'lucide-react/icons/upload';
import * as iUserRound from 'lucide-react/icons/user-round';
import * as iUsers from 'lucide-react/icons/users';
import * as iVolume2 from 'lucide-react/icons/volume-2';
import * as iWallet from 'lucide-react/icons/wallet';
import * as iWifiOff from 'lucide-react/icons/wifi-off';
import * as iWind from 'lucide-react/icons/wind';
import * as iWrench from 'lucide-react/icons/wrench';
import * as iX from 'lucide-react/icons/x';
import * as iZap from 'lucide-react/icons/zap';

/* Lucide icons, drawn from their raw paths so each can act out what it means when something happens. */

type Node = [tag: string, attrs: Record<string, string>][];
type Act = 'draw' | 'ring' | 'drive' | 'pop' | 'beat' | 'turn' | 'flip' | 'rise' | 'flash' | 'spin';

export const ICONS = {
  home: [iHouse, 'draw'],
  equipment: [iBedDouble, 'draw'],
  care: [iHandHeart, 'beat'],
  rentals: [iCalendarCheck, 'draw'],
  siren: [iSiren, 'flash'],
  ambulance: [iAmbulance, 'drive'],
  truck: [iTruck, 'drive'],
  bell: [iBell, 'ring'],
  search: [iSearch, 'pop'],
  mic: [iMic, 'pop'],
  send: [iSend, 'rise'],
  close: [iX, 'turn'],
  next: [iChevronRight, 'pop'],
  down: [iChevronDown, 'pop'],
  back: [iArrowLeft, 'pop'],
  go: [iArrowRight, 'pop'],
  phone: [iPhone, 'ring'],
  calling: [iPhoneCall, 'ring'],
  chat: [iMessageCircle, 'pop'],
  pin: [iMapPin, 'rise'],
  nav: [iNavigation, 'rise'],
  qr: [iQrCode, 'draw'],
  scan: [iScanLine, 'pop'],
  camera: [iCamera, 'pop'],
  check: [iCheck, 'draw'],
  done: [iCircleCheck, 'draw'],
  plus: [iPlus, 'turn'],
  minus: [iMinus, 'pop'],
  clock: [iClock, 'draw'],
  calendar: [iCalendarDays, 'draw'],
  wallet: [iWallet, 'pop'],
  rupee: [iIndianRupee, 'flip'],
  wrench: [iWrench, 'ring'],
  clean: [iSparkles, 'pop'],
  star: [iStar, 'pop'],
  moon: [iMoon, 'ring'],
  sun: [iSun, 'turn'],
  language: [iLanguages, 'pop'],
  people: [iUsers, 'pop'],
  person: [iUserRound, 'pop'],
  shop: [iStore, 'draw'],
  settings: [iSettings, 'turn'],
  papers: [iFileText, 'draw'],
  pen: [iPenLine, 'draw'],
  speak: [iVolume2, 'pop'],
  stop: [iSquare, 'pop'],
  spin3d: [iRotate3d, 'turn'],
  undo: [iUndo2, 'pop'],
  warn: [iTriangleAlert, 'ring'],
  alarm: [iAlarmClock, 'ring'],
  boxes: [iBoxes, 'draw'],
  chart: [iChartColumn, 'draw'],
  heart: [iHeartPulse, 'beat'],
  drops: [iDroplets, 'rise'],
  wind: [iWind, 'draw'],
  pill: [iPill, 'turn'],
  test: [iTestTube, 'ring'],
  share: [iShare2, 'pop'],
  upload: [iUpload, 'rise'],
  bin: [iTrash2, 'ring'],
  lock: [iLock, 'pop'],
  unlock: [iLockOpen, 'pop'],
  door: [iDoorOpen, 'draw'],
  shield: [iShieldCheck, 'draw'],
  list: [iListChecks, 'draw'],
  notes: [iNotebookPen, 'draw'],
  zap: [iZap, 'flash'],
  refresh: [iRefreshCw, 'turn'],
  info: [iInfo, 'pop'],
  offline: [iWifiOff, 'draw'],
  receipt: [iReceiptIndianRupee, 'draw'],
  loading: [iLoaderCircle, 'pop'],
  temp: [iThermometer, 'rise'],
  gauge: [iGauge, 'draw'],
  good: [iSmile, 'pop'],
  same: [iMeh, 'pop'],
  low: [iFrown, 'pop'],
  hospital: [iHospital, 'draw'],
  play: [iPlay, 'pop'],
  route: [iRoute, 'draw'],
  print: [iPrinter, 'pop'],
  card: [iIdCard, 'flip'],
  image: [iImage, 'pop'],
  more: [iLayoutGrid, 'draw'],
  tag: [iTag, 'ring'],
  history: [iHistory, 'turn'],
  repeat: [iRepeat, 'turn'],
  floor: [iBuilding2, 'draw'],
  key: [iKeyRound, 'ring'],
  ear: [iAudioLines, 'beat'],
  walk: [iPersonStanding, 'pop'],
  pay: [iWallet, 'pop'],
  map: [iMap, 'draw'],
  contact: [iContact, 'pop'],
} satisfies Record<string, [object, Act]>;

export type IconName = keyof typeof ICONS;
export const isIcon = (s: string): s is IconName => s in ICONS;

interface Props {
  i: IconName;
  size?: number;
  /** Play the icon's own movement on arrival, and again whenever this value changes. */
  live?: string | number | boolean;
  act?: Act;
  weight?: number;
  className?: string;
  label?: string;
}

export function Icon({ i, size = 24, live, act, weight = 2.1, className = '', label }: Props) {
  const [mod, own] = ICONS[i];
  const node = (mod as unknown as { __iconData: { node: Node } }).__iconData.node;
  const move = act ?? own;
  const on = live !== undefined && live !== false;
  return (
    <svg
      key={on ? String(live) : 'still'}
      className={`ic ${on ? `ic-${move}` : ''} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {node.map(([tag, { key, ...attrs }]) => createElement(tag, { key, ...attrs, ...(on && move === 'draw' ? { pathLength: 1 } : {}) }))}
    </svg>
  );
}
