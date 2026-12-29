import { smoothstep } from '../math/smoothstep';
import type { FadeRamp } from '../../@types/animation/FadeRamp';

/**
 * This frame's ramps by id: the `on` ids ramp to 1, every other to 0 and is dropped on arrival.
 * A ramp turned around midway continues from its current value.
 */
export function stepFadeRamps<Id>(
  previous: ReadonlyMap<Id, FadeRamp>,
  on: readonly Id[],
  fadeMs: { readonly in: number; readonly out: number },
  nowMs: number,
): ReadonlyMap<Id, FadeRamp> {
  const next = new Map<Id, FadeRamp>();
  for (const id of new Set([...previous.keys(), ...on])) {
    const to = on.includes(id) ? 1 : 0;
    const last = previous.get(id) ?? { from: 0, to: 0, sinceMs: nowMs, blend: 0 };
    const ms = last.to === 1 ? fadeMs.in : fadeMs.out;
    const t = smoothstep(last.sinceMs, last.sinceMs + ms, nowMs);
    const blend = last.from + (last.to - last.from) * t;
    if (to === 0 && blend === 0) continue;
    next.set(id, last.to === to ? { ...last, blend } : { from: blend, to, sinceMs: nowMs, blend });
  }
  return next;
}
