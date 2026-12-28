import type { FieldTarget } from '../../../../src/layers/milkyWay/splats/@types/FieldTarget';

/** The texture and the one view the field module binds. */
export type FieldRow = { readonly texture: GPUTexture; readonly target: FieldTarget };
