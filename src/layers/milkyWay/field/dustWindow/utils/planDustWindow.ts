import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { DustWindowState } from '../@types/DustWindowState';
import {
  ISM_MAP_DUST_WINDOW_GROW_FRAMES,
  ISM_MAP_DUST_WINDOW_TILE,
  ISM_MAP_DUST_WINDOW_TILES_PER_FRAME,
} from '../../ismMap/data/ismMapDustWindow.constants';

/** Steps of the full reach the shown radius falls in. */
const RADIUS_STEPS = 8;

/**
 * One frame of the camera window: the tiles to bake now, nearest first. The caller must record
 * their bake before drawing, since `state.radius` afterwards covers them. `source` is the map
 * bake's identity: a new one, or another window `size`, empties the window.
 */
export function planDustWindow(
  state: DustWindowState,
  eye: Vec3,
  cell: number,
  size: number,
  source: unknown,
): { readonly x: number; readonly z: number }[] {
  const side = size / ISM_MAP_DUST_WINDOW_TILE;
  const tile = ISM_MAP_DUST_WINDOW_TILE * cell;
  // One tile short of half the window, so a wanted tile never lands on a slot in view.
  const reach = (size / 2 - ISM_MAP_DUST_WINDOW_TILE) * cell;
  // Tiles are baked one past the reach, so a moving eye finds them ready and the shown radius,
  // which every ray's taps are placed by, holds still.
  const wanted = reach + tile;
  if (state.source !== source || state.slots.length !== side * side) {
    state.slots = Array(side * side).fill(null);
    state.source = source;
    state.radius = 0;
  }
  // The shader fades on the distance from the eye, so this far above the disc none of it shows.
  if (Math.abs(eye[1]) > 2 * reach) {
    state.radius = 0;
    state.pending = false;
    return [];
  }

  const slotOf = (x: number, z: number): number =>
    (((z % side) + side) % side) * side + (((x % side) + side) % side);
  const missing: { x: number; z: number; distance: number }[] = [];
  const cx = Math.floor(eye[0] / tile);
  const cz = Math.floor(eye[2] / tile);
  for (let z = cz - side / 2; z < cz + side / 2; z++) {
    for (let x = cx - side / 2; x < cx + side / 2; x++) {
      const distance = Math.hypot(
        Math.max(x * tile - eye[0], 0, eye[0] - (x + 1) * tile),
        Math.max(z * tile - eye[2], 0, eye[2] - (z + 1) * tile),
      );
      const held = state.slots[slotOf(x, z)];
      if (distance < wanted && (held?.x !== x || held.z !== z)) missing.push({ x, z, distance });
    }
  }
  missing.sort((a, b) => a.distance - b.distance);
  const baked = missing.slice(0, ISM_MAP_DUST_WINDOW_TILES_PER_FRAME).map(({ x, z }) => ({ x, z }));
  for (const one of baked) state.slots[slotOf(one.x, one.z)] = one;

  const ready = Math.min(reach, missing[baked.length]?.distance ?? reach);
  // An outrun bake is ready to a distance that jitters by a few percent a frame. The radius
  // drops in whole steps and grows again only with two to spare, so it holds still.
  const step = reach / RADIUS_STEPS;
  let growing = false;
  if (ready < state.radius) {
    state.radius = Math.floor(ready / step) * step;
  } else if (ready === reach || ready >= state.radius + 2 * step) {
    state.radius = Math.min(ready, state.radius + reach / ISM_MAP_DUST_WINDOW_GROW_FRAMES);
    growing = state.radius < ready;
  }
  state.pending = missing.length > baked.length || growing;
  return baked;
}
