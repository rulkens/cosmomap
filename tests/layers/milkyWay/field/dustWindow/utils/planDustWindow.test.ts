import { describe, expect, it } from 'vitest';
import { createDustWindowState } from '../../../../../../src/layers/milkyWay/field/dustWindow/utils/createDustWindowState';
import { planDustWindow } from '../../../../../../src/layers/milkyWay/field/dustWindow/utils/planDustWindow';

const CELL = 1;
const TILE = 16 * CELL;
const SIZE = 256;

/** Distance from the eye to the nearest tile in view that has never been baked. */
function nearestUnbaked(baked: Set<string>, x: number, z: number): number {
  let nearest = Infinity;
  for (let tz = -20; tz < 20; tz++) {
    for (let tx = -20; tx < 40; tx++) {
      if (baked.has(`${tx},${tz}`)) continue;
      const dx = Math.max(tx * TILE - x, 0, x - (tx + 1) * TILE);
      const dz = Math.max(tz * TILE - z, 0, z - (tz + 1) * TILE);
      nearest = Math.min(nearest, Math.hypot(dx, dz));
    }
  }
  return nearest;
}

describe('planDustWindow', () => {
  it('never shows a radius that reaches an unbaked tile while the eye flies', () => {
    const state = createDustWindowState();
    const baked = new Set<string>();
    const source = {};
    for (let frame = 0; frame < 200; frame++) {
      // Still, then fast enough to outrun the bake.
      const x = frame < 60 ? 0 : (frame - 60) * 9;
      for (const tile of planDustWindow(state, [x, 0, 0], CELL, SIZE, source)) {
        baked.add(`${tile.x},${tile.z}`);
      }
      expect(state.radius).toBeLessThanOrEqual(nearestUnbaked(baked, x, 0) + 1e-9);
    }
  });

  it('reaches the full radius and stops asking for frames', () => {
    const state = createDustWindowState();
    const source = {};
    for (let frame = 0; frame < 100; frame++) planDustWindow(state, [5, 0, 5], CELL, SIZE, source);
    expect(state.radius).toBeCloseTo(112 * CELL);
    expect(state.pending).toBe(false);
    expect(planDustWindow(state, [5, 0, 5], CELL, SIZE, source)).toHaveLength(0);
  });

  it('holds the full radius while the bake keeps up with a sideways move', () => {
    const state = createDustWindowState();
    const source = {};
    const radii = new Set<number>();
    for (let frame = 0; frame < 200; frame++) {
      // Half a tile a frame: a right-drag at 8 kpc.
      planDustWindow(state, [Math.max(0, frame - 60) * 8, 0, 5], CELL, SIZE, source);
      if (frame > 60) radii.add(state.radius);
    }
    // A radius that changes moves every ray's taps, which shows as flicker.
    expect([...radii]).toEqual([112 * CELL]);
  });

  it('holds one radius while a fast eye outruns the bake', () => {
    const state = createDustWindowState();
    const source = {};
    const radii: number[] = [];
    for (let frame = 0; frame < 200; frame++) {
      // A tile a frame: a fast drag round the centre.
      planDustWindow(state, [Math.max(0, frame - 60) * TILE, 0, frame * 0.3], CELL, SIZE, source);
      if (frame > 100) radii.push(state.radius);
    }
    // It may step down once as the jitter finds its floor, never back and forth.
    const changes = radii.filter((radius, i) => i > 0 && radius !== radii[i - 1]);
    expect(changes.length).toBeLessThanOrEqual(1);
    expect(radii.at(-1)).toBeGreaterThan(0);
  });

  it('empties the window when the map bake changes', () => {
    const state = createDustWindowState();
    for (let frame = 0; frame < 100; frame++) planDustWindow(state, [0, 0, 0], CELL, SIZE, 'first');
    planDustWindow(state, [0, 0, 0], CELL, SIZE, 'second');
    expect(state.radius).toBeLessThan(112 * CELL * 0.1);
  });

  it('empties the window when its size changes, though the map bake did not', () => {
    const state = createDustWindowState();
    for (let frame = 0; frame < 100; frame++) planDustWindow(state, [0, 0, 0], CELL, SIZE, 'map');
    planDustWindow(state, [0, 0, 0], CELL, SIZE / 2, 'map');
    expect(state.slots).toHaveLength(64);
    expect(state.radius).toBeLessThan(48 * CELL * 0.1 + 48 / 30);
  });
});
