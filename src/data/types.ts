import type { T2 } from '../lib/i18n';
import type { Area, Hospital } from './agra';
import type { KindId, PlanId, ServiceId, Shift, VanType } from './catalog';

export type Mode = 'family' | 'team' | 'owner';
export type StaffId = 'rakesh' | 'imran' | 'suresh' | 'sunita' | 'meena' | 'arun' | 'kavita' | 'rohit';

/** All day fields are offsets from today (0 today, 1 tomorrow, -4 four days ago). Fields called `at` or `t0` are clock times in ms. */

export interface Unit {
  id: string;
  kind: KindId;
  no: number;
  option: string;
  service?: T2;
  cleaned: number;
  nextService: number;
  serviceWork: T2;
  used: number;
  checks: string[];
  log: { day: number; text: T2 }[];
}

export type RentalStatus = 'new' | 'ready' | 'onway' | 'here' | 'pickup' | 'done';

export interface Rental {
  id: string;
  kind: KindId;
  option: string;
  unit?: string;
  who: T2;
  area: Area;
  address?: string;
  mine?: true;
  plan: PlanId;
  start: number;
  end: number;
  rent: number;
  deposit: number;
  paid: boolean;
  method?: 'upi' | 'cash';
  status: RentalStatus;
  at?: number;
  staff?: StaffId;
  /** Where the van is. `p0` waits until somebody opens the map, then `t0` starts the clock. */
  ride?: { p0: number; t0?: number; secs: number };
  fresh?: true;
  night?: true;
  reminded?: number;
  extended?: number;
  proof: { scan?: boolean; photo?: string; sign?: string; cash?: boolean };
}

export interface CareNote { at: number; text: T2; mood: 'good' | 'same' | 'low'; bp?: string; sugar?: string; temp?: string }
export interface Care {
  id: string;
  service: ServiceId;
  shift: Shift;
  start: number;
  days: number;
  staff?: StaffId;
  who: T2;
  area: Area;
  mine?: true;
  price: number;
  helps: number[];
  notes: CareNote[];
  checkedIn?: number;
}

export interface Order {
  id: string;
  type: 'medicines' | 'sample' | 'refill';
  who: T2;
  area: Area;
  mine?: true;
  lines: T2[];
  photo?: string;
  price: number;
  day: number;
  slot: T2;
  /** When the slot starts, 0 to 23. */
  hour: number;
  status: 'new' | 'ready' | 'done';
  staff?: StaffId;
}

export type TripStatus = 'planned' | 'finding' | 'assigned' | 'coming' | 'arrived' | 'riding' | 'reached' | 'cancelled';
export interface Trip {
  id: string;
  van: VanType;
  who: T2;
  mine?: true;
  from: Area;
  address?: string;
  to: Hospital | 'home';
  says: T2[];
  floor?: number;
  lift?: boolean;
  status: TripStatus;
  /** When the current status began. */
  t0: number;
  day?: number;
  slot?: string;
  hour?: number;
  vehicle?: string;
  km: number;
  fare: number;
  rated?: number;
}

export interface Due { id: string; who: T2; what: T2; amount: number; day: number; paid?: number; method?: 'upi' | 'cash'; mine?: true; rental?: string }

export interface Note { id: string; to: Mode; icon: string; title: T2; body: T2; at: number; read?: boolean; link?: string }

export interface Patient { name: T2; call: T2; age: number; blood: string; conditions: T2; allergies: T2; medicines: T2; doctor: T2; contact: string }

export interface Msg { id: string; me?: boolean; text: T2; cards?: Card[]; at: number }

/** Things the assistant can put in the chat. */
export type Card =
  | { t: 'machine'; kind: KindId }
  | { t: 'room'; kinds: KindId[]; nurse: boolean }
  | { t: 'rental'; id: string }
  | { t: 'care'; service: ServiceId }
  | { t: 'staff'; id: StaffId }
  | { t: 'steps'; kind: KindId }
  | { t: 'sos' }
  | { t: 'shop' }
  | { t: 'late'; id: string }
  | { t: 'stock'; kind: KindId }
  | { t: 'dues' }
  | { t: 'go'; to: string; label: T2 };
