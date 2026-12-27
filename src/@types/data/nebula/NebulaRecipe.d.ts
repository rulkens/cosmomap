/**
 * `data/nebulae/<id>/recipe.json`: everything the bake knows about one nebula. All pixel
 * coordinates are in the working image (`image.sizePx`); level 0 has one voxel per such pixel in
 * x and y.
 */

import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';
import type { NebulaRecipeLayer } from './NebulaRecipeLayer';

export type NebulaRecipe = {
  readonly image: {
    /** Name under `data/raw/nebulae/<id>/`. */
    readonly file: string;
    readonly url: string;
    readonly credit: string;
    readonly sizePx: readonly [w: number, h: number];
    readonly widthArcmin: number;
    /** Image up, from north towards the image's right. */
    readonly rollDeg: number;
  };
  /** Removed by hand: centre, radius and diffraction-spike length, in image px. */
  readonly stars: readonly {
    readonly x: number;
    readonly y: number;
    readonly r: number;
    readonly spike?: number;
  }[];
  /** Image areas that are not a surface. */
  readonly haze: readonly (readonly (readonly [x: number, y: number])[])[];
  readonly layers: readonly NebulaRecipeLayer[];
  readonly zRangePc: readonly [far: number, near: number];
  /** The cluster that lights the gas, pc from the image centre (x right, y up, z to the Sun). */
  readonly light: { readonly positionPc: Vec3 };
  readonly dust: {
    readonly peakPerPc: number;
    readonly maxHalfThicknessPc: number;
    readonly seed: number;
  };
};
