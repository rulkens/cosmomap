import { decodeGalaxyMap } from '../../../../../utils/galaxy/decodeGalaxyMap';
import type { GalaxyMaps } from '../../../@types/galaxy/GalaxyMaps';
import { lightGridOf } from '../../lightGuide/utils/lightGridOf';
import { splineKnots } from './splineKnots';

/** Angles a ring's mean light is taken over. */
const AROUND = 64;

const read = new WeakMap<GalaxyMaps, readonly [number, ReadonlyMap<string, number>]>();

/**
 * How strong each arm is in measured maps: the starlight on its curve over its ring's mean, minus 1,
 * averaged along it, by the curve's id in `maps.curves` (where the arms lie in the maps, wherever
 * they have been dragged since).
 */
export function armStrengthsOf(maps: GalaxyMaps, youngShare: number): ReadonlyMap<string, number> {
  // Asked on the main thread for every step of a drag, over maps a drag leaves alone.
  const held = read.get(maps);
  if (held?.[0] === youngShare) return held[1];
  const { old, young, curves } = maps;
  const shape = old.grid;
  const grid = lightGridOf(
    shape.kind === 'square'
      ? { grid: 'square', az: shape.size, rings: shape.size, rMin: 0 }
      : { az: shape.columns, rings: shape.rings, rMin: shape.rMin },
  );
  const [aged, fresh] = [decodeGalaxyMap(old, 'light'), decodeGalaxyMap(young, 'light')];
  const lightAt = (radius: number, angle: number): number => {
    const [column, row] = grid.at(radius * Math.cos(angle), radius * Math.sin(angle));
    const x = grid.wraps
      ? (Math.round(column) + grid.columns) % grid.columns
      : Math.min(grid.columns - 1, Math.max(0, Math.round(column)));
    const cell = Math.min(grid.rows - 1, Math.max(0, Math.round(row))) * grid.columns + x;
    return (1 - youngShare) * aged[cell]! + youngShare * fresh[cell]!;
  };

  const strengths = new Map<string, number>();
  for (const { id, nodes } of curves) {
    const knots = splineKnots(nodes);
    if (!knots) continue;
    const ratios = knots.a.flatMap((angle, i) => {
      const radius = Math.exp(knots.u[i]!);
      let ring = 0;
      for (let k = 0; k < AROUND; k++) ring += lightAt(radius, (2 * Math.PI * k) / AROUND);
      return radius < 1 && ring > 0 ? [lightAt(radius, angle) / (ring / AROUND)] : [];
    });
    if (ratios.length > 0) {
      strengths.set(id, ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length - 1);
    }
  }
  read.set(maps, [youngShare, strengths]);
  return strengths;
}
