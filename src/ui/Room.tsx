import { useEffect, useRef } from 'react';
import place from '../assets/3d/room.json';
import type { KindId } from '../data/catalog';
import { Icon } from './icons';

const files = import.meta.glob<string>('../assets/3d/*.webp', { eager: true, query: '?url', import: 'default' });
export const art = (id: string) => files[`../assets/3d/${id}.webp`]!;

/** A 3D still. Decorative by default: the words beside it say what it is. */
export function Still({ id, alt = '', className = '', eager, name }: { id: string; alt?: string; className?: string; eager?: boolean; name?: string }) {
  return <img src={art(id)} alt={alt} className={`object-contain ${className}`} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} style={name ? { viewTransitionName: name } : undefined} />;
}

export type RoomThing = keyof typeof place;
export const inRoom = (k: string): k is RoomThing => k in place;

/** Back to front, so nearer things cover farther ones. */
const ORDER: RoomThing[] = ['monitor', 'pump', 'ventilator', 'bed', 'bipap', 'nebulizer', 'suction', 'cylinder', 'concentrator', 'nurse', 'wheelchair'];

export interface RoomItem { id: RoomThing; ghost?: boolean; pin?: string; sub?: string; warn?: boolean; onTap?: () => void }

const visits = new Map<string, Set<string>>();

/** The patient's room, built from pictures that share one camera. Anything newly added drops in. */
export function Room({ items, className = '', label, onAdd, addLabel, remember }: { items: RoomItem[]; className?: string; label: string; onAdd?: () => void; addLabel?: string; /** Keep what was here between visits, so a machine delivered meanwhile drops in on return. */ remember?: string }) {
  const seen = useRef<Set<string> | null>(null);
  const known = useRef(remember ? visits.get(remember) : undefined).current ?? seen.current;
  useEffect(() => {
    seen.current = new Set(items.map((i) => `${i.id}${i.ghost ? '?' : ''}`));
    if (remember) visits.set(remember, seen.current);
  });
  return (
    <div className={`relative aspect-[1180/1062] ${className}`}>
      <img src={art('room-base')} alt={label} className="absolute inset-0 size-full" draggable={false} fetchPriority="high" />
      {ORDER.flatMap((id) => items.find((i) => i.id === id) ?? []).map((it) => {
        const p = place[it.id];
        const isNew = known ? !known.has(`${it.id}${it.ghost ? '?' : ''}`) : false;
        return <img key={`${it.id}${it.ghost ? '?' : ''}`} src={art(`room-${it.id}`)} alt="" draggable={false} className={`absolute ${it.ghost ? 'ghost' : isNew ? 'drop' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, height: `${p.h}%` }} />;
      })}
      {items.filter((i) => i.pin).map((it) => {
        const [x, y] = place[it.id].pin as [number, number];
        return (
          <button key={it.id} type="button" onClick={it.onTap} className="absolute z-10 -translate-x-1/2 -translate-y-full cursor-pointer px-1 pt-3 pb-1.5 text-left active:scale-95" style={{ left: `${Math.min(78, Math.max(20, x))}%`, top: `${y + 1}%` }}>
            <span className={`relative block rounded-xl px-2.5 py-1 shadow-float ${it.warn ? 'bg-yellow' : 'bg-white'} text-navy`}>
              <span className="block text-[0.875rem] leading-tight font-bold whitespace-nowrap">{it.pin}</span>
              {it.sub && <span className="block text-[0.8125rem] leading-tight whitespace-nowrap">{it.sub}</span>}
              <svg width="14" height="8" viewBox="0 0 14 8" className={`absolute top-full left-1/2 -mt-px -translate-x-1/2 ${it.warn ? 'text-yellow' : 'text-white'}`} aria-hidden>
                <path d="M0 0H14L8.4 6.6Q7 8 5.6 6.6Z" fill="currentColor" />
              </svg>
            </span>
          </button>
        );
      })}
      {onAdd && (
        <button type="button" onClick={onAdd} className="absolute right-[6%] bottom-[3%] z-10 inline-flex min-h-12 items-center gap-1.5 rounded-full bg-white/16 py-1 pr-4 pl-3 font-semibold text-white active:bg-white/28">
          <Icon i="plus" size={20} />
          {addLabel}
        </button>
      )}
    </div>
  );
}

export const roomOf = (kinds: (KindId | 'nurse')[]): RoomThing[] => kinds.filter(inRoom);
