import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import type { KindId, Machine } from '../data/catalog';
import { tap } from '../lib/device';
import { useL } from '../lib/i18n';
import { Still } from '../ui/Room';
import { Icon } from '../ui/icons';
import type { Sweep } from './kit';
import * as models from './machines';
import { calm, stage } from './stage';

/** Which way each machine faces best, in radians. Matches the still pictures so the change to live 3D is not noticed. */
const TURN: Partial<Record<KindId, number>> = { bed: 0.62, wheelchair: 0.72 };

/** The machine itself, to turn with a finger. Dots mark the parts worth knowing. */
export default function Viewer({ machine, className = '' }: { machine: Machine; className?: string }) {
  const L = useL();
  const host = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const face = useRef<(i: number) => void>(() => {});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spot, setSpot] = useState<number>();

  useEffect(() => {
    const el = host.current!;
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(20, 1, 0.05, 60);
    const model = models[machine.id]();
    const size = new T.Box3().setFromObject(model);
    const mid = size.getCenter(new T.Vector3());
    const dim = size.getSize(new T.Vector3());
    const R = size.getBoundingSphere(new T.Sphere()).radius;
    model.position.set(-mid.x, 0, -mid.z);
    const table = new T.Group();
    table.add(model);
    scene.add(table);

    const ground = new T.Mesh(new T.CircleGeometry(R * 4, 40), new T.ShadowMaterial({ color: '#03194a', opacity: 0.34 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    const key = new T.DirectionalLight('#fff6ea', 2.3);
    key.position.set(-R * 1.6, R * 3.4, R * 2.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.normalBias = R * 0.012;
    key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: R * 0.2, far: R * 9 });
    const fill = new T.DirectionalLight('#cfe0ff', 0.7);
    fill.position.set(R * 3, R, R);
    scene.add(ground, key, fill);

    const rest = -(TURN[machine.id] ?? 0.52);
    let [turn, tilt, spin, wantTurn, wantTilt] = [rest, 0.3, 0, undefined as number | undefined, 0.3];
    let held = false;
    let touched = calm();
    const sweeps: { s: Sweep; bg: string }[] = [];
    model.traverse((o) => {
      const s = o.userData.sweep as Sweep | undefined;
      if (!s) return;
      const c = (s.map.image as HTMLCanvasElement).getContext('2d')!.getImageData(2, 2, 1, 1).data;
      sweeps.push({ s, bg: `rgb(${c[0]},${c[1]},${c[2]})` });
    });
    let drawn = 0;
    let first = true;
    const p = new T.Vector3();
    const n = new T.Vector3();

    let set: ReturnType<typeof stage>;
    try {
      set = stage(
        el,
        (now, dt) => {
          if (wantTurn !== undefined) {
            turn += (wantTurn - turn) * Math.min(1, dt * 7);
            tilt += (wantTilt - tilt) * Math.min(1, dt * 7);
            if (Math.abs(wantTurn - turn) < 0.004) wantTurn = undefined;
          } else if (!held) {
            spin *= 0.94;
            turn += spin + (touched ? 0 : Math.sin(now / 2600) * dt * 0.22);
          }
          table.rotation.y = turn;
          const h = Math.sin(tilt);
          const wide = Math.hypot(dim.x, dim.z) / 2;
          const far = Math.max((dim.y / 2) * Math.cos(tilt) + wide * h * 0.8, (wide * 1.02) / cam.aspect) * 1.12 / Math.tan((cam.fov * Math.PI) / 360) + wide * 0.6;
          cam.position.set(0, mid.y + h * far, Math.cos(tilt) * far);
          cam.lookAt(0, mid.y * 0.94, 0);
          if (sweeps.length && now - drawn > 50 && !calm()) {
            drawn = now;
            for (const { s, bg } of sweeps) {
              const c = s.map.image as HTMLCanvasElement;
              const g = c.getContext('2d')!;
              s.draw(g, c.width, c.height);
              g.fillStyle = bg;
              g.fillRect(((now / 2800) % 1) * c.width * s.part, 0, c.width * 0.05, c.height);
              s.map.needsUpdate = true;
            }
          }
          set.renderer.render(scene, cam);
          machine.spots.forEach(({ at }, i) => {
            const d = dots.current[i];
            if (!d) return;
            p.set(...at).applyMatrix4(model.matrixWorld);
            const front = n.copy(p).setY(0).normalize().z > -0.55;
            p.project(cam);
            d.style.transform = `translate(${((p.x + 1) / 2) * el.clientWidth}px, ${((1 - p.y) / 2) * el.clientHeight}px) translate(-50%, -50%)`;
            d.style.opacity = front ? '1' : '0.35';
          });
          if (first) {
            first = false;
            setReady(true);
          }
        },
        (w, h) => {
          cam.aspect = w / h;
          cam.updateProjectionMatrix();
        },
      );
    } catch {
      setFailed(true);
      return;
    }
    scene.environment = set.env;
    scene.environmentIntensity = 0.62;

    face.current = (i) => {
      const [x, , z] = machine.spots[i]!.at;
      const a = Math.atan2(x - mid.x, z - mid.z);
      const to = -a * 0.8;
      wantTurn = turn + Math.atan2(Math.sin(to - turn), Math.cos(to - turn));
      wantTilt = 0.34;
      touched = true;
    };

    let [px, py] = [0, 0];
    const down = (e: PointerEvent) => {
      held = touched = true;
      wantTurn = undefined;
      spin = 0;
      [px, py] = [e.clientX, e.clientY];
      el.setPointerCapture(e.pointerId);
    };
    const drag = (e: PointerEvent) => {
      if (!held) return;
      spin = (e.clientX - px) * 0.011;
      turn += spin;
      tilt = Math.min(1, Math.max(0.04, tilt + (e.clientY - py) * 0.006));
      [px, py] = [e.clientX, e.clientY];
    };
    const up = () => (held = false);
    const keys = (e: KeyboardEvent) => {
      const by = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
      if (!by) return;
      e.preventDefault();
      touched = true;
      wantTurn = (wantTurn ?? turn) + by;
      wantTilt = tilt;
    };
    const off = new AbortController();
    const { signal } = off;
    el.addEventListener('pointerdown', down, { signal });
    el.addEventListener('pointermove', drag, { signal });
    el.addEventListener('pointerup', up, { signal });
    el.addEventListener('pointercancel', up, { signal });
    el.addEventListener('keydown', keys, { signal });
    return () => {
      off.abort();
      set.stop(scene);
    };
  }, [machine]);

  return (
    <div className={`relative ${className}`}>
      <Still id={machine.id} alt={L(...machine.name)} eager className={`absolute inset-0 m-auto size-full p-6 transition-opacity duration-300 ${ready ? 'opacity-0' : ''}`} name="machine" />
      {!failed && (
        <>
          <div ref={host} tabIndex={0} role="img" aria-label={L(`${machine.name[0]} in 3D. Use the arrow keys to turn it.`, `${machine.name[1]}, 3D में। घुमाने के लिए तीर के बटन दबाएँ।`)} className={`absolute inset-0 size-full cursor-grab touch-pan-y active:cursor-grabbing ${ready ? '' : 'opacity-0'} transition-opacity duration-300`} />
          {ready && machine.spots.map((s, i) => (
            <button key={i} ref={(b) => void (dots.current[i] = b)} type="button" aria-pressed={spot === i} aria-label={L(...s.text)} onClick={() => { tap(); setSpot(i); face.current(i); }} className="absolute top-0 left-0 grid size-12 cursor-pointer place-items-center transition-opacity duration-300">
              <span className={`relative isolate size-5 rounded-full border-3 border-white ${spot === i ? 'bg-yellow' : 'ping bg-red'}`} />
            </button>
          ))}
        </>
      )}
      <p aria-live="polite" className="pointer-events-none absolute inset-x-4 bottom-1 flex min-h-11 items-center justify-center text-center">
        {spot !== undefined ? (
          <span key={spot} className="up rounded-ctl bg-white px-3.5 py-2 leading-snug font-semibold text-navy">{L(...machine.spots[spot]!.text)}</span>
        ) : (
          ready && <span className="t-sm inline-flex items-center gap-1.5 text-white"><Icon i="spin3d" size={19} live />{L('Turn it, or tap a dot', 'घुमाएँ, या बिंदु छुएँ')}</span>
        )}
      </p>
    </div>
  );
}
