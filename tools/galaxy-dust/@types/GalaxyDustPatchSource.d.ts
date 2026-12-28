/** A residual field that fill patches can be cut from, where `known` is 1. */
export type GalaxyDustPatchSource = {
  readonly az: number;
  readonly rings: number;
  readonly residual: Float32Array;
  readonly known: Uint8Array;
};
