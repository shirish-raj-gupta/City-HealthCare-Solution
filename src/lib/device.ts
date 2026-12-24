import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor, SystemBarType, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Lang } from './i18n';

/* Everything that touches the phone. In a browser each of these falls back to the web version or does nothing. */

export const native = Capacitor.isNativePlatform();
const voice = (lang: Lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');
const quiet = () => {};

export const tap = () => void Haptics.impact({ style: ImpactStyle.Light }).catch(quiet);
export const thud = () => void Haptics.impact({ style: ImpactStyle.Heavy }).catch(quiet);
export const cheer = () => void Haptics.notification({ type: NotificationType.Success }).catch(quiet);

/** Colours the phone's clock and battery: light on a dark top, dark on a map. Old phones keep a blue strip above the page, so there they stay light. */
export const bars = (light: boolean) => {
  if (!native) return;
  const strip = !parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'));
  void SystemBars.setStyle({ style: light || strip ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar: SystemBarType.StatusBar }).catch(quiet);
};
if (native) void SystemBars.setStyle({ style: SystemBarsStyle.Light, bar: SystemBarType.NavigationBar }).catch(quiet);

/* ---------- Notifications ---------- */

let allowed = false;
export const canNotify = () => native && allowed;

export async function askToNotify() {
  if (!native) return;
  await LocalNotifications.createChannel({ id: 'care', name: 'City Health Care', importance: 5, vibration: true }).catch(quiet);
  allowed = (await LocalNotifications.requestPermissions().catch(() => undefined))?.display === 'granted';
}

let nextId = 1;
export function notify(title: string, body: string, extra: { mode: string; link?: string }) {
  void LocalNotifications.schedule({ notifications: [{ id: (Date.now() % 1_000_000) * 10 + (nextId++ % 10), title, body, channelId: 'care', extra, foreground: true, isExactNotification: false }] }).catch(quiet);
}
export const onNotificationTap = (go: (extra: { mode: string; link?: string }) => void) => {
  if (native) void LocalNotifications.addListener('localNotificationActionPerformed', (e) => go(e.notification.extra));
};

/* ---------- Voice ---------- */

export async function speak(text: string, lang: Lang) {
  hush();
  if (native) return TextToSpeech.speak({ text, lang: voice(lang), rate: 0.95 }).catch(quiet);
  if (!('speechSynthesis' in window)) return;
  await new Promise<void>((done) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice(lang);
    u.rate = 0.95;
    u.onend = u.onerror = () => done();
    speechSynthesis.speak(u);
  });
}
export function hush() {
  if (native) void TextToSpeech.stop().catch(quiet);
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
}

interface WebEar { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void; onend: () => void; onerror: () => void }
type EarClass = new () => WebEar;
const webEar = () => (window as unknown as { SpeechRecognition?: EarClass; webkitSpeechRecognition?: EarClass }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: EarClass }).webkitSpeechRecognition;

/** Listens until the person stops talking. Returns a function that ends it early, or undefined when this phone cannot listen. */
export async function listen(lang: Lang, heard: (text: string, final: boolean) => void): Promise<(() => void) | undefined> {
  if (native) {
    if (!(await SpeechRecognition.available().catch(() => ({ available: false }))).available) return;
    if ((await SpeechRecognition.requestPermissions().catch(() => undefined))?.speechRecognition !== 'granted') return;
    let last = '';
    await SpeechRecognition.removeAllListeners();
    await SpeechRecognition.addListener('partialResults', ({ matches }) => heard((last = matches[0] ?? last), false));
    await SpeechRecognition.addListener('listeningState', ({ status }) => {
      if (status === 'stopped') heard(last, true);
    });
    await SpeechRecognition.start({ language: voice(lang), maxResults: 1, partialResults: true, popup: false }).catch(() => heard('', true));
    return () => void SpeechRecognition.stop().catch(quiet);
  }
  const Ear = webEar();
  if (!Ear) return;
  const ear = new Ear();
  let last = '';
  ear.lang = voice(lang);
  ear.interimResults = true;
  ear.onresult = (e) => heard((last = Array.from(e.results, (r) => r[0]!.transcript).join(' ')), false);
  ear.onend = () => heard(last, true);
  ear.onerror = () => {};
  ear.start();
  return () => ear.stop();
}

/* ---------- Camera ---------- */

/** Opens the scanner and returns what the sticker says, or undefined when closed. */
export const scan = (help: string) =>
  import('@capacitor/barcode-scanner')
    .then(({ CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint }) => CapacitorBarcodeScanner.scanBarcode({ hint: CapacitorBarcodeScannerTypeHint.QR_CODE, scanInstructions: help, vibrateOnScan: true }))
    .then((r) => r.ScanResult || undefined)
    .catch(() => undefined);

/** Shrinks a photo so a whole demo's worth fits in the phone's storage. */
export async function shrink(file: File, max = 560): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const el = document.createElement('canvas');
  el.width = Math.round(img.width * k);
  el.height = Math.round(img.height * k);
  el.getContext('2d')!.drawImage(img, 0, 0, el.width, el.height);
  return el.toDataURL('image/jpeg', 0.66);
}

/* ---------- Reaching people ---------- */

export const callLink = (n: string) => `tel:${n.length === 10 ? '+91' : ''}${n}`;
export const waLink = (text: string, to?: string) => `https://wa.me/${to ? `91${to}` : ''}?text=${encodeURIComponent(text)}`;

export const whereAmI = () =>
  new Promise<string | undefined>((done) => {
    if (!navigator.geolocation) return done(undefined);
    navigator.geolocation.getCurrentPosition((p) => done(`https://maps.google.com/?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`), () => done(undefined), { timeout: 6000, maximumAge: 60_000 });
  });
