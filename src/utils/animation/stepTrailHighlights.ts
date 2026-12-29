import { smoothstep } from '../math/smoothstep';
import {
  TRAIL_HIGHLIGHT_FADE_IN_MS,
  TRAIL_HIGHLIGHT_FADE_OUT_MS,
} from '../../data/bodies/orbitTrailConstants';
import type { TrailHighlight } from '../../@types/animation/TrailHighlight';

/**
 * This frame's trail highlights by pick id: the `highlighted` ids ramp to 1, every other to 0 and
 * is dropped on arrival. A ramp turned around midway continues from its current value.
 */
export function stepTrailHighlights(
  previous: ReadonlyMap<number, TrailHighlight>,
  highlighted: readonly number[],
  nowMs: number,
): ReadonlyMap<number, TrailHighlight> {
  const next = new Map<number, TrailHighlight>();
  for (const pickId of new Set([...previous.keys(), ...highlighted])) {
    const to = highlighted.includes(pickId) ? 1 : 0;
    const last = previous.get(pickId) ?? { from: 0, to: 0, sinceMs: nowMs, blend: 0 };
    const ms = last.to === 1 ? TRAIL_HIGHLIGHT_FADE_IN_MS : TRAIL_HIGHLIGHT_FADE_OUT_MS;
    const t = smoothstep(last.sinceMs, last.sinceMs + ms, nowMs);
    // Not the lerp at t = 1: rounding could miss `to`, and the loop would never rest.
    const blend = t === 1 ? last.to : last.from + (last.to - last.from) * t;
    if (to === 0 && blend === 0) continue;
    next.set(
      pickId,
      last.to === to ? { ...last, blend } : { from: blend, to, sinceMs: nowMs, blend },
    );
  }
  return next;
}
