// Installs the app on a running emulator or a plugged-in phone, uses it for two minutes and keeps pictures of the real screen.
//
//   node scripts/phone.mjs android/app/build/outputs/apk/debug/app-debug.apk shots
//
// It talks to the app through Chrome's debugging protocol, which debug builds allow, so it needs only adb and Node 22.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [apk, out = 'shots'] = process.argv.slice(2);
const APP = 'in.cityhealthcare.agra';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 27 });
const sh = (cmd) => adb('shell', cmd).toString().trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wrong = [];
const facts = [];
const check = (what, ok, detail = '') => {
  facts.push(`${ok ? 'ok   ' : 'WRONG'} ${what}${detail === '' ? '' : ` (${detail})`}`);
  if (!ok) wrong.push(`${what}${detail === '' ? '' : ` (${detail})`}`);
};

async function until(what, test, ms = 40_000) {
  const end = Date.now() + ms;
  let last = '';
  while (Date.now() < end) {
    try {
      const got = await test();
      if (got) return got;
    } catch (e) {
      last = `: ${e.message.split('\n')[0]}`;
    }
    await sleep(250);
  }
  throw new Error(`waited ${ms / 1000} s for ${what}${last}`);
}

let shot = 0;
const snap = (name) => writeFileSync(join(out, `${String(++shot).padStart(2, '0')}-${name}.png`), adb('exec-out', 'screencap', '-p'));

/** Connects to the page inside the app. */
async function attach() {
  const pid = await until('the app to start', () => sh(`pidof ${APP}`));
  const url = await until('the page inside the app', async () => {
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
    const pages = await (await fetch('http://127.0.0.1:9333/json')).json();
    return pages.find((p) => p.type === 'page')?.webSocketDebuggerUrl;
  });
  const ws = new WebSocket(url);
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = () => no(new Error('the app refused the debugging connection'));
  });
  const waiting = new Map();
  let id = 0;
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') wrong.push(`page error: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`.slice(0, 400));
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  };
  const send = (method, params = {}) =>
    new Promise((ok, no) => {
      waiting.set(++id, (m) => (m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send('Runtime.enable');
  const read = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  /** Middle of the control whose spoken name starts like this, once nothing covers it. */
  const place = (name) =>
    until(`"${name}" on the screen`, () =>
      read(`(() => {
        const e = [...document.querySelectorAll('button, a, input, [role=radio]')].find((x) => x.checkVisibility() && (x.getAttribute('aria-label') ?? (x.labels?.[0] ?? x).textContent).trim().startsWith(${JSON.stringify(name)}));
        if (!e) return;
        e.scrollIntoView({ block: 'center' });
        const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y);
        return top && (e.contains(top) || top.contains(e)) ? { x, y } : undefined;
      })()`),
    );
  /** Puts a finger down and lifts it again. */
  const touch = async (at, ms = 60) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await sleep(ms);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const tap = async (name) => {
    await place(name);
    await sleep(350); // let it finish moving
    await touch(await place(name));
    await sleep(700);
  };
  const type = async (name, text) => {
    await tap(name);
    await send('Input.insertText', { text });
  };
  const see = (text) => until(`the words "${text}"`, () => read(`document.body.innerText.includes(${JSON.stringify(text)})`));
  const route = () => read('location.hash');
  return { send, read, place, touch, tap, type, see, route, close: () => ws.close() };
}

async function use() {
  const webview = sh('dumpsys webviewupdate').match(/Current WebView package.*?\(.*?,\s*([\d.]+)/)?.[1] ?? 'unknown';
  facts.push(`Android ${sh('getprop ro.build.version.release')}, WebView ${webview}`);
  adb('install', '-r', '-g', apk);
  sh('logcat -c');
  sh(`am start -n ${APP}/.MainActivity`);
  await sleep(500);
  snap('launch');

  let app = await attach();
  await app.see('A hospital room');
  await sleep(1500);
  snap('welcome');
  const top = await app.read(`document.documentElement.style.getPropertyValue('--safe-area-inset-top')`);
  facts.push(`the page draws ${parseFloat(top) ? `behind the clock (${top})` : 'below the clock'}`);

  await app.tap('Start');
  await app.type('Mobile number', '9812345670');
  await app.tap('Continue');
  await app.tap('My father');
  await app.see('Papa’s room');
  await sleep(2500);
  snap('home');

  await app.tap('Equipment');
  await app.tap('Wheelchair');
  await app.see('Turn it, or tap a dot');
  await sleep(3000);
  snap('machine-3d');
  sh('input keyevent 4');
  check('the back button returns to the list', await until('the list', async () => (await app.route()) === '#/rent').catch(() => false), await app.route());

  await app.tap('Home');
  await app.tap('Say what the patient needs');
  const tall = await app.read('innerHeight');
  await app.tap('Your question');
  const typing = await until('the keyboard', () => /mInputShown=true/.test(sh('dumpsys input_method')), 10_000).catch(() => false);
  await sleep(1500);
  await app.send('Input.insertText', { text: 'oxygen machine for my father' });
  await sleep(500);
  snap('keyboard');
  const box = await app.read(`(() => ({ low: document.querySelector('form').getBoundingClientRect().bottom, high: visualViewport.height, all: innerHeight }))()`);
  check('the keyboard opens', typing);
  check('the question box stays above the keyboard', box.low <= box.high + 1 && box.high < tall - 100, JSON.stringify({ ...box, tall }));
  await app.tap('Send');
  await app.see('Oxygen');
  await sleep(1200);
  snap('answer');
  if (/mInputShown=true/.test(sh('dumpsys input_method'))) sh('input keyevent 4');
  await sleep(600);
  sh('input keyevent 4');
  await until('home again', async () => (await app.route()) === '#/home');

  await app.tap('Ambulance');
  await app.tap('Trouble breathing');
  await app.touch(await app.place('Hold to send the ambulance'), 1400);
  await until('a van on its way', () => app.read(`/away|starting now/.test(document.body.innerText)`));
  await sleep(5000);
  snap('ambulance-map');
  const posted = sh('dumpsys notification --noredact').split('NotificationRecord').filter((x) => x.includes(`pkg=${APP}`)).length;
  check('the phone shows notifications', posted > 0, posted);
  sh('cmd statusbar expand-notifications');
  await sleep(1800);
  snap('notifications');
  sh('cmd statusbar collapse');
  app.close();

  sh('settings put system font_scale 1.3');
  await sleep(4000);
  app = await attach();
  await app.see('108');
  sh('input keyevent 4');
  await sleep(1500);
  await app.tap('Home').catch(() => {});
  await sleep(2500);
  snap('large-text');
  const wide = await app.read(`[...document.querySelectorAll('main *')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.getBoundingClientRect().right > innerWidth + 1).length`);
  check('nothing runs off the side in large text', wide === 0, wide);
  app.close();
  sh('settings put system font_scale 1.0');

  sh(`am force-stop ${APP}`);
  sh(`am start -n ${APP}/.MainActivity`);
  app = await attach();
  await app.see('Papa’s room');
  check('the booking is still there after a restart', await app.read(`JSON.parse(localStorage.getItem('city-care-1')).state.trips.some((t) => t.mine)`));
  await sleep(2000);
  snap('after-restart');
  app.close();
}

mkdirSync(out, { recursive: true });
try {
  await use();
} catch (e) {
  wrong.push(e.message);
  try {
    snap('stopped');
  } catch {
    // The phone itself is gone. The message above says why.
  }
}
const crash = sh('logcat -d -b crash').split('\n').filter((l) => /FATAL|Exception|Error/.test(l)).slice(0, 4);
if (crash.length) wrong.push(`the app crashed: ${crash.join(' | ')}`);
const log = sh('logcat -d').split('\n').filter((l) => / E (Capacitor|chromium|AndroidRuntime)/.test(l));
writeFileSync(join(out, 'report.txt'), [...facts, '', ...wrong.map((w) => `WRONG ${w}`), '', ...log.slice(0, 80)].join('\n'));
console.log(facts.join('\n'));
for (const w of wrong) console.log(`::error title=On the phone::${w.replaceAll('\n', ' ')}`);
if (log.length) console.log(`::notice title=Phone log::${log.slice(0, 6).join(' | ').slice(0, 1500)}`);
process.exit(wrong.length ? 1 : 0);
