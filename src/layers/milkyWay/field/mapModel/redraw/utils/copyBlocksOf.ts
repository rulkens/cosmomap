import type { ArmField } from '../@types/ArmField';
import type { CopySource } from '../@types/CopySource';
import type { OwnTexture } from '../@types/OwnTexture';
import { REDRAW_BLOCK, REDRAW_SEARCH } from '../data/redraw.constants';
import { armLookOf } from './arms/armLookOf';

const TURN = 2 * Math.PI;
const { samples: SAMPLES, turns: TURNS } = REDRAW_SEARCH;
/** cos and sin of every turn tried. */
const SWINGS = Array.from({ length: TURNS }, (_, t) => {
  const turn = TURN * (t / TURNS - Math.round(t / TURNS));
  return [turn, Math.cos(turn), Math.sin(turn)] as const;
});

/**
 * How each place of the edit is copied from the measured maps. The disc is tiled by blocks, each a
 * turn about the centre, found by laying the arms as they were over the arms as they are: so a copy
 * keeps its radius, and its place on, inside or between arms. A changed arm is never copied back
 * where it was, its place there no longer matching.
 */
export function copyBlocksOf(own: OwnTexture, target: ArmField) {
  const picks = new Map<number, number>();
  const H = REDRAW_BLOCK;
  const sectorsOf = (ring: number) => Math.max(4, Math.round(Math.PI * ring));
  // Past the last light there is nothing to copy: such a block reads from the outermost lit ones.
  const inwardOf = (ring: number) => Math.max(0, ring * H - own.litRadius + H);
  const want: [number, number] = [0, 0];
  const is: [number, number] = [0, 0];
  const places = new Float64Array(5 * SAMPLES * SAMPLES);

  const search = (ring: number, sector: number): number => {
    const key = ring * 1024 + sector;
    const found = picks.get(key);
    if (found !== undefined) return found;
    const arc = TURN / sectorsOf(ring);
    let [used, changed] = [0, 0];
    for (let i = 0; i < SAMPLES; i++) {
      const r = ring * H + H * ((2 * i + 1) / SAMPLES - 1);
      if (r <= 0 || r > 1) continue;
      const back = Math.abs(r - inwardOf(ring)) / r;
      for (let j = 0; j < SAMPLES; j++) {
        const angle = arc * (sector + (2 * j + 1) / SAMPLES - 1);
        const [x, z] = [r * Math.cos(angle), r * Math.sin(angle)];
        armLookOf(target, own.usual, x, z, want);
        armLookOf(own.field, own.usual, x, z, is);
        const off = Math.min(1, Math.hypot(want[0] - is[0], want[1] - is[1]));
        changed = Math.max(changed, off);
        places.set([x * back, z * back, want[0], want[1], 1 + 4 * off], used);
        used += 5;
      }
    }
    let best = 0;
    // Where no arm changed the picture is its own best copy.
    let least = changed < 0.05 ? -1 : Infinity;
    for (let t = 0; least >= 0 && t < TURNS; t++) {
      const [turn, cos, sin] = SWINGS[t]!;
      // Barely turned, a copy shows as a double of what is beside it.
      let cost = 0.02 * changed * Math.max(0, 1 - Math.abs(turn) / 0.5);
      let weights = 0;
      for (let p = 0; p < used; p += 5) weights += places[p + 4]!;
      cost *= weights;
      for (let p = 0; p < used && cost < least * weights; p += 5) {
        const [x, z] = [places[p]!, places[p + 1]!];
        const [near, side, bare] = own.look(x * cos - z * sin, x * sin + z * cos);
        const weight = places[p + 4]!;
        cost += weight * ((near - places[p + 2]!) ** 2 + (side - places[p + 3]!) ** 2) + bare;
      }
      if (cost / Math.max(weights, 1) < least) [least, best] = [cost / Math.max(weights, 1), turn];
    }
    picks.set(key, best);
    return best;
  };

  /** Fills `out` with the up to four blocks' offers for a place, their weights summing to 1. */
  return (r: number, angle: number, out: CopySource[]): number => {
    const at = r / H;
    let [count, sum] = [0, 0];
    for (let ring = Math.floor(at); ring <= Math.floor(at) + 1; ring++) {
      const sectors = sectorsOf(ring);
      const place = ((angle / TURN + 1) % 1) * sectors;
      for (let next = Math.floor(place); next <= Math.floor(place) + 1; next++) {
        // Cubed, so that two copies share a narrow band only: their mean is softer than either.
        const weight = ((1 - Math.abs(at - ring)) * (1 - Math.abs(place - next))) ** 3;
        if (weight < 1e-4) continue;
        const source = out[count++]!;
        source.weight = weight;
        source.turn = search(ring, next % sectors);
        source.inward = inwardOf(ring);
        sum += weight;
      }
    }
    for (let i = 0; i < count; i++) out[i]!.weight /= sum;
    return count;
  };
}
