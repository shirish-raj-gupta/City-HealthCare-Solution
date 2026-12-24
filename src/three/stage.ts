import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Adds a canvas to `host` that draws only while someone can see it. Throws when the phone has no WebGL, so callers can show a picture instead. */
export function stage(host: HTMLElement, frame: (now: number, dt: number) => void, resize: (w: number, h: number) => void) {
  const el = document.createElement('canvas');
  el.className = 'absolute inset-0 size-full';
  const renderer = new T.WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: 'low-power' });
  host.prepend(el);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();

  let raf = 0;
  let last = 0;
  let seen = true;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    frame(now, Math.min(0.05, (now - last) / 1000));
    last = now;
  };
  const play = () => {
    cancelAnimationFrame(raf);
    if (seen && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  const box = new ResizeObserver(([e]) => {
    const { width: w, height: h } = e!.contentRect;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    resize(w, h);
  });
  const eye = new IntersectionObserver(([e]) => {
    seen = e!.isIntersecting;
    play();
  });
  box.observe(el);
  eye.observe(el);
  document.addEventListener('visibilitychange', play);
  return {
    renderer,
    env,
    stop(scene: T.Scene) {
      cancelAnimationFrame(raf);
      box.disconnect();
      eye.disconnect();
      document.removeEventListener('visibilitychange', play);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
