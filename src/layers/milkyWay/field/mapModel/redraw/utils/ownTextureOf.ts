import { DRAWN_ARMS_MEASURED_CONTRAST } from '../../../drawnArms/data/drawnArms.constants';
import type { GalaxyMaps } from '../../../../@types/galaxy/GalaxyMaps';
import type { OwnQuantity } from '../@types/OwnQuantity';
import type { OwnTexture } from '../@types/OwnTexture';
import {
  REDRAW_ARM_REACH,
  REDRAW_DETAIL_TAIL,
  REDRAW_EXCESS_SIDE,
  REDRAW_LOOK_SIDE,
  REDRAW_MOST_STRENGTH,
  REDRAW_OUTER_SCALE,
  REDRAW_OWN_ARM,
  REDRAW_PATCH_SIGMA,
  REDRAW_PROFILE,
  REDRAW_PROFILE_HELD,
} from '../data/redraw.constants';
import { OWN_QUANTITIES } from '../data/ownQuantities.constants';
import { armExcessOf } from './arms/armExcessOf';
import { armFieldOf } from './arms/armFieldOf';
import { armLookOf } from './arms/armLookOf';
import { levelledCurves } from './arms/levelledCurves';
import { redrawCellsOf } from './redrawCellsOf';
import { sampleSquare } from './sampleSquare';
import { galaxyMapCodesOf } from '../../../../../../utils/galaxy/galaxyMapCodesOf';

const { radii: BINS, offsets: OFFSETS } = REDRAW_PROFILE;
const RADII = Array.from({ length: BINS }, (_, i) => (i + 0.5) / BINS);

const held = new WeakMap<GalaxyMaps, readonly [number, OwnTexture]>();

/** Read once per stored maps: every step of a drag asks over the same ones. */
export function ownTextureOf(maps: GalaxyMaps, youngShare: number): OwnTexture {
  const cached = held.get(maps);
  if (cached?.[0] === youngShare) return cached[1];

  const curves = levelledCurves(maps, youngShare, maps.curves);
  const field = armFieldOf(curves);
  const dustCells = redrawCellsOf(maps.dust.grid);
  const lightCells = redrawCellsOf(maps.old.grid);
  const cells = {
    dust: dustCells,
    old: lightCells,
    young: lightCells,
    lineLight: lightCells,
    colour: lightCells,
  };
  const measured = {} as Record<OwnQuantity, Float32Array>;
  for (const name of OWN_QUANTITIES) {
    const of =
      name === 'colour'
        ? (code: number) => -0.2 + (1.6 * code) / 255
        : (code: number) => (code / 255) ** 2;
    measured[name] = galaxyMapCodesOf(maps[name]).map(of);
  }

  let [onArm, onArmCount] = [0, 0];
  const offsets = new Map<typeof dustCells, Float32Array>();
  for (const grid of [dustCells, lightCells]) {
    const out = new Float32Array(grid.x.length);
    for (let i = 0; i < out.length; i++) {
      const [x, z] = [grid.x[i]!, grid.z[i]!];
      out[i] = field.offset(x, z);
      if (grid === lightCells && Math.abs(out[i]!) < 0.5) {
        [onArm, onArmCount] = [onArm + field.strength(x, z), onArmCount + 1];
      }
    }
    offsets.set(grid, out);
  }
  const usual = onArmCount ? Math.max(0.2, onArm / onArmCount) : DRAWN_ARMS_MEASURED_CONTRAST;

  // The usual level: by radius between the arms, and what an arm adds to that across its width.
  const slot = (offset: number) =>
    Math.round(((offset / REDRAW_ARM_REACH + 1) / 2) * (OFFSETS - 1));
  const tables = {} as Record<OwnQuantity, { between: number[]; excess: number[][] }>;
  for (const name of OWN_QUANTITIES) {
    const { radius } = cells[name];
    const offset = offsets.get(cells[name])!;
    const values = measured[name];
    const zeros = () => new Float64Array(BINS * (OFFSETS + 2));
    const [sum, count] = [zeros(), zeros()];
    for (let cell = 0; cell < values.length; cell++) {
      // A square map's corners are off the disc.
      if (radius[cell]! > 1) continue;
      const row = Math.min(BINS - 1, Math.floor(radius[cell]! * BINS)) * (OFFSETS + 2);
      const value = values[cell]!;
      const far = Math.abs(offset[cell]!) > 0.8 * REDRAW_ARM_REACH;
      for (const k of [slot(offset[cell]!), far ? OFFSETS : -1, OFFSETS + 1]) {
        if (k < 0) continue;
        sum[row + k]! += value;
        count[row + k]!++;
      }
    }
    // A small galaxy's generated map has so few cells to a bin that 40 would leave no arm at all.
    const enough =
      maps[name].grid.kind === 'square' ? Math.max(1, Math.min(40, values.length >> 12)) : 40;
    const mean = (row: number, k: number): number | null => {
      const at = row * (OFFSETS + 2) + k;
      return count[at]! >= enough ? sum[at]! / count[at]! : null;
    };
    const between: number[] = [];
    for (let row = 0; row < BINS; row++) {
      between.push(mean(row, OFFSETS) ?? mean(row, OFFSETS + 1) ?? between[row - 1] ?? 0);
    }
    const excess: number[][] = [];
    for (let row = 0; row < BINS; row++) {
      excess.push(
        Array.from({ length: OFFSETS }, (_, k) => {
          if (curves.length === 0) {
            const { over, at, spread } = REDRAW_OWN_ARM[name];
            const across = (k / (OFFSETS - 1)) * 2 * REDRAW_ARM_REACH - REDRAW_ARM_REACH;
            const share = over * Math.exp(-(((across - at) / spread) ** 2));
            return name === 'colour' ? share : share * between[row]!;
          }
          let [got, n] = [0, 0];
          for (let near = Math.max(0, row - 2); near <= Math.min(BINS - 1, row + 2); near++) {
            const value = mean(near, k);
            if (value !== null) [got, n] = [got + value - between[near]!, n + 1];
          }
          if (n) return got / n;
          // Past the last traced arm, an arm fades outward as a disc does.
          return (excess[row - 1]?.[k] ?? 0) * Math.exp(-1 / (BINS * REDRAW_OUTER_SCALE));
        }),
      );
    }
    tables[name] = { between, excess };
  }

  const between = (name: OwnQuantity, r: number): number => {
    const values = tables[name].between;
    const at = Math.min(BINS - 1, Math.max(0, r * BINS - 0.5));
    const row = Math.min(BINS - 2, Math.floor(at));
    return values[row]! + (values[row + 1]! - values[row]!) * (at - row);
  };
  const profile = (name: OwnQuantity, r: number, offset: number): number => {
    const { excess } = tables[name];
    const at = Math.min(BINS - 1, Math.max(0, r * BINS - 0.5));
    const row = Math.min(BINS - 2, Math.floor(at));
    const k = ((offset / REDRAW_ARM_REACH + 1) / 2) * (OFFSETS - 1);
    const low = Math.min(OFFSETS - 2, Math.max(0, Math.floor(k)));
    const [inner, outer] = [excess[row]!, excess[row + 1]!];
    const share = at - row;
    const [left, right] = [
      inner[low]! * (1 - share) + outer[low]! * share,
      inner[low + 1]! * (1 - share) + outer[low + 1]! * share,
    ];
    // Run out to nothing by the reach: the profile has no edge.
    const out = (Math.abs(offset) - REDRAW_PROFILE_HELD) / (REDRAW_ARM_REACH - REDRAW_PROFILE_HELD);
    const fade = 1 - Math.min(1, Math.max(0, out));
    const value = (left + (right - left) * (k - low)) * fade * fade * (3 - 2 * fade);
    // An arm adds to the level and carves no trench beside itself; only its colour goes both ways.
    return name === 'colour' ? value : Math.max(0, value);
  };
  const arms = armExcessOf(curves, usual, profile);

  const slow = {} as Record<OwnQuantity, Float32Array>;
  const fine = {} as Record<OwnQuantity, Float32Array>;
  const offered = {} as Record<OwnQuantity, Float32Array>;
  for (const name of OWN_QUANTITIES) {
    const grid = cells[name];
    const { x, z, radius } = grid;
    const values = measured[name];
    const arm = sampleSquare(arms[name], REDRAW_EXCESS_SIDE);
    const added = Float32Array.from(values, (_, cell) => arm(x[cell]!, z[cell]!));
    // What is wider than a patch is the level's to say, not the copy's. The arms are taken out
    // first and put back sharp, or a removed one would leave ridges beside a trough.
    const rest = grid.blur(
      values.map((v, cell) => v - added[cell]!),
      REDRAW_PATCH_SIGMA,
    );
    const level = rest.map((v, cell) => {
      const sum = v + added[cell]!;
      if (name === 'colour') return sum;
      return Math.max(sum, 0.5 * between(name, radius[cell]!), 1e-5);
    });
    slow[name] = level;
    fine[name] = values.map((v, cell) => {
      const s = level[cell]!;
      if (name === 'colour') return v - s;
      if (v < s) return v / s;
      // Over the level the ratio is taken over a floor, so that a speck in the dark stays finite.
      const floor = 0.2 * between(name, radius[cell]!) + 1e-4;
      return (v + floor) / (s + floor);
    });
    // Where the maps hold next to nothing there is no texture: copied, it would cut a black hole.
    offered[name] = fine[name].map((detail, cell) => {
      if (name === 'colour') return detail;
      const usual = between(name, radius[cell]!);
      return rest[cell]! + added[cell]! < 0.5 * usual ? 1 : detail;
    });
  }

  const side = REDRAW_LOOK_SIDE;
  const at = (i: number) => ((i + 0.5) * 2) / side - 1;
  const seen: [number, number] = [0, 0];
  const looks = Array.from({ length: side * side }, (_, cell) => {
    const [x, z] = [at(cell % side), at(Math.floor(cell / side))];
    armLookOf(field, usual, x, z, seen);
    const usualLight = between('old', Math.sqrt(x * x + z * z));
    const bare = measured.old[lightCells.nearest(x, z)]! < 0.25 * usualLight ? 1 : 0;
    return [seen[0], seen[1], bare] as const;
  });
  const cellOf = (v: number) => Math.min(side - 1, Math.max(0, ((v + 1) * side) >> 1));
  const look = (x: number, z: number) => looks[cellOf(z) * side + cellOf(x)]!;

  const light = RADII.map((r) => between('old', r) + between('young', r));
  const least = 0.002 * Math.max(...light);
  let lit = BINS - 1;
  while (lit > 0 && light[lit]! < least) lit--;

  // The range of detail the galaxy itself shows where it is lit: a copy is held to it.
  const range = {} as Record<OwnQuantity, readonly [number, number]>;
  for (const name of OWN_QUANTITIES) {
    const { x, z } = cells[name];
    const lowest = fine[name].filter(
      (_, i) => i % 7 === 0 && Math.hypot(x[i]!, z[i]!) < RADII[lit]!,
    );
    lowest.sort();
    const at = (share: number) => lowest[Math.round(share * (lowest.length - 1))] ?? 0;
    range[name] = [at(REDRAW_DETAIL_TAIL), at(1 - REDRAW_DETAIL_TAIL)];
  }

  const own: OwnTexture = {
    curves,
    field,
    usual,
    look,
    litRadius: RADII[lit]!,
    cells,
    measured,
    slow,
    fine,
    offered,
    range,
    between,
    profile,
    arms,
  };
  held.set(maps, [youngShare, own]);
  return own;
}
