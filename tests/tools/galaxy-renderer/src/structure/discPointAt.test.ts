/**
 * Risk: a dragged handle lands somewhere else than under the pointer, on a tilted camera or a
 * warped disc.
 */
import { describe, expect, it } from 'vitest';
import { describeGalaxy } from '../../../../../src/services/engine/galaxyGenerator/shared/describeGalaxy';
import { DEFAULT_GALAXY_PARAMS } from '../../../../../tools/galaxy-renderer/src/data/defaultGalaxyParams';
import type { DiscPoint } from '../../../../../tools/galaxy-renderer/@types/structure/DiscPoint';
import { discPointAt } from '../../../../../tools/galaxy-renderer/src/structure/discPointAt';
import { projectDiscPoint } from '../../../../../tools/galaxy-renderer/src/structure/projectDiscPoint';

const geometry = describeGalaxy({
  ...DEFAULT_GALAXY_PARAMS,
  shared: { ...DEFAULT_GALAXY_PARAMS.shared, warpStrength: 0.2, warpStart: 0.4, warpTwist: 0.5 },
});

/** A camera `el` radians above the disc's plane, far off, perspective and all. Column-major. */
function view(el: number): Float32Array {
  const [sin, cos] = [Math.sin(el), Math.cos(el)];
  const far = geometry.outerRadius * 4;
  // eye = (0, sin, cos) * far, looking at the origin: right = x, up = (0, cos, -sin).
  return new Float32Array([2, 0, 0, 0, 0, 2 * cos, 0, -sin, 0, -2 * sin, 0, -cos, 0, 0, 0, far]);
}

describe('discPointAt', () => {
  it('undoes the projection of a warped disc seen at a tilt', () => {
    const viewProj = view(0.7);
    for (const point of [
      [0.2, 0.1],
      [-0.6, 0.5],
      [0.3, -0.85],
    ] as DiscPoint[]) {
      const screen = projectDiscPoint(point, geometry, viewProj, 1000, 800)!;
      const near: DiscPoint = [point[0] + 0.1, point[1] - 0.1];
      const found = discPointAt(screen, geometry, viewProj, 1000, 800, near)!;
      expect(found[0]).toBeCloseTo(point[0], 4);
      expect(found[1]).toBeCloseTo(point[1], 4);
    }
  });

  it('gives up within a few degrees of edge-on', () => {
    expect(discPointAt([500, 400], geometry, view(0.03), 1000, 800, [0, 0])).toBeNull();
  });
});
