import type { SplatTarget } from '../../../../src/layers/milkyWay/splats/@types/SplatTarget';

/** The texture and the one view the field module binds. */
export type FieldRow = { readonly texture: GPUTexture; readonly target: SplatTarget };
