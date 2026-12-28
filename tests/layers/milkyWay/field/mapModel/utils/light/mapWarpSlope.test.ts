import { describe, expect, it } from 'vitest';
import { fake } from '../../../../../../helpers/fake';
import type { GalaxyDescription } from '../../../../../../../src/@types/galaxy/GalaxyDescription';
import { mapWarpHeight } from '../../../../../../../src/layers/milkyWay/field/mapModel/shape/utils/mapWarpHeight';
import { mapWarpSlope } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapWarpSlope';

describe('mapWarpSlope', () => {
  it('bounds the gradient of the drawn warp, and not loosely', () => {
    const warp = { height: 0.11, start: 0.5, twist: -0.4 };
    const geometry = fake<GalaxyDescription>({
      warpStrength: warp.height / 0.4,
      warpTwist: warp.twist,
      warpStartRadius: warp.start,
      outerRadius: 1,
    });
    const heightAt = (x: number, z: number): number =>
      mapWarpHeight(Math.hypot(x, z), Math.atan2(z, x), geometry);
    const step = 1e-5;
    let steepest = 0;
    for (let radius = 0.05; radius <= 1.299; radius += 0.01) {
      for (let azimuth = 0; azimuth < 2 * Math.PI; azimuth += 0.05) {
        const x = radius * Math.cos(azimuth);
        const z = radius * Math.sin(azimuth);
        const slope = Math.hypot(
          (heightAt(x + step, z) - heightAt(x - step, z)) / (2 * step),
          (heightAt(x, z + step) - heightAt(x, z - step)) / (2 * step),
        );
        steepest = Math.max(steepest, slope);
      }
    }
    const bound = mapWarpSlope(warp, 1, 1.3);
    expect(steepest).toBeLessThanOrEqual(bound);
    expect(steepest).toBeGreaterThan(0.8 * bound);
  });
});
