import { useCallback } from 'react';
import { useStore } from '../data/store';

export type Lang = 'en' | 'hi';
/** English, then Hindi. */
export type T2 = readonly [en: string, hi: string];

export const pick = (lang: Lang, t: T2) => t[lang === 'hi' ? 1 : 0];

/** `L('Book', 'बुक करें')` or `L(...machine.name)`. Both languages sit side by side in the screen that uses them. */
export function useL() {
  const lang = useStore((s) => s.lang);
  return useCallback((en: string, hi: string) => (lang === 'hi' ? hi : en), [lang]);
}

export const useLang = () => useStore((s) => s.lang);
