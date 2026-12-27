import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';
import type { ArmField } from './ArmField';
import type { OwnQuantity } from './OwnQuantity';
import type { RedrawCells } from './RedrawCells';

/** A galaxy's measured maps taken apart: its usual level across an arm, and what differs from it. */
export type OwnTexture = {
  /** The curves as they lie in the maps, at their measured strength, and the field of them. */
  readonly curves: readonly GalaxyArmCurve[];
  readonly field: ArmField;
  /** The strength of its usual arm, which a curve's own is read against. */
  readonly usual: number;
  /**
   * `field` as `armLookOf` reads it, at the nearest of a coarse grid, for the search; `bare` is 1 where
   * the maps hold next to no starlight: a gap in the data, not to be copied.
   */
  readonly look: (x: number, z: number) => readonly [near: number, side: number, bare: number];
  /** The outermost radius with light enough to copy from. */
  readonly litRadius: number;
  readonly cells: Readonly<Record<OwnQuantity, RedrawCells>>;
  readonly measured: Readonly<Record<OwnQuantity, Float32Array>>;
  /**
   * Each measured map taken apart, cell by cell: its level at the patch scale and wider, its arms
   * sharp in it, and what stands over that (a factor; colour: the g-r).
   */
  readonly slow: Readonly<Record<OwnQuantity, Float32Array>>;
  readonly fine: Readonly<Record<OwnQuantity, Float32Array>>;
  /** `fine` as a copy takes it: 1 where the maps hold no texture to give. */
  readonly offered: Readonly<Record<OwnQuantity, Float32Array>>;
  /** The least and most detail it shows, tails aside. */
  readonly range: Readonly<Record<OwnQuantity, readonly [number, number]>>;
  /** The usual level between the arms at `r`, and what a usual arm adds to it `offset` widths across. */
  readonly between: (name: OwnQuantity, r: number) => number;
  readonly profile: (name: OwnQuantity, r: number, offset: number) => number;
  /** What the curves as measured add, at every place (`armExcessOf`). */
  readonly arms: Readonly<Record<OwnQuantity, Float32Array>>;
};
