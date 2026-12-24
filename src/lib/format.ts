import { pick } from './i18n';
import type { Lang, T2 } from './i18n';

const inr = new Intl.NumberFormat('en-IN');
export const rupee = (n: number) => `₹${inr.format(Math.round(n))}`;
export const count = (n: number) => inr.format(n);

const DAY = 86_400_000;
const loc = (lang: Lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');

/** Days are stored as offsets from today, so the sample data never goes stale. */
export function dateOf(offset: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return new Date(d.getTime() + offset * DAY);
}

export const near = (offset: number): T2 | undefined =>
  offset === 0 ? ['Today', 'आज'] : offset === 1 ? ['Tomorrow', 'कल'] : offset === -1 ? ['Yesterday', 'बीता कल'] : undefined;

/** "Today", "Tomorrow", then "Thu 26 Dec". */
export function day(offset: number, lang: Lang, named = true) {
  const n = named && near(offset);
  if (n) return pick(lang, n);
  return new Intl.DateTimeFormat(loc(lang), { weekday: 'short', day: 'numeric', month: lang === 'hi' ? 'long' : 'short' }).format(dateOf(offset)).replace(',', '');
}

/** The same inside an English sentence: "today", "tomorrow", "Thu 26 Dec". */
export const onDay = (offset: number, lang: Lang) => (near(offset) ? day(offset, lang).toLowerCase() : day(offset, lang));

export const dayNum = (offset: number) => dateOf(offset).getDate();
export const weekday = (offset: number, lang: Lang) => new Intl.DateTimeFormat(loc(lang), { weekday: 'short' }).format(dateOf(offset));
export const month = (offset: number, lang: Lang, width: 'short' | 'long' = lang === 'hi' ? 'long' : 'short') => new Intl.DateTimeFormat(loc(lang), { month: width }).format(dateOf(offset));

/** "6:15 PM", and in Hindi the part of the day first, as people say it: "शाम 6:15". */
export function clock(ms: number, lang: Lang = 'en') {
  const [time, half] = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).format(ms).toUpperCase().split(/\s/) as [string, string];
  const h = new Date(ms).getHours();
  return lang === 'en' ? `${time}\u00a0${half}` : `${h < 4 || h > 19 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : 'शाम'}\u00a0${time}`;
}

export function ago(ms: number, lang: Lang) {
  const min = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  const t: T2 = min < 1 ? ['now', 'अभी'] : min < 60 ? [`${min} min ago`, `${min} मिनट पहले`] : min < 1440 ? [`${Math.round(min / 60)} h ago`, `${Math.round(min / 60)} घंटे पहले`] : min < 2880 ? ['1 day ago', '1 दिन पहले'] : [`${Math.floor(min / 1440)} days ago`, `${Math.floor(min / 1440)} दिन पहले`];
  return pick(lang, t);
}

/** A name inside a sentence: "hospital bed", but still "BiPAP machine" and "10 L". */
export const low = (s: string) => s.replace(/^[A-Z](?=[a-z]+\b)/, (c) => c.toLowerCase());

export const days = (n: number): T2 => [n === 1 ? '1 day' : `${n} days`, `${n} दिन`];

/** Clock time in ms on a day given as an offset from today. */
export const atHour = (offset: number, hour: number) => dateOf(offset).setHours(hour, 0, 0, 0);
/** Which day a clock time falls on, counted from today. */
export const dayOf = (ms: number) => Math.round((new Date(ms).setHours(12, 0, 0, 0) - dateOf(0).getTime()) / DAY);
export const hourOf = (ms: number) => new Date(ms).getHours() + new Date(ms).getMinutes() / 60;
