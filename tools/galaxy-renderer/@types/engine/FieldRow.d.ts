import type { FieldTarget } from '../../../../src/layers/milkyWay/field/@types/FieldTarget';

/** The texture (the bench copies the dust one) and the one view the field module binds. */
export type FieldRow = { readonly texture: GPUTexture; readonly target: FieldTarget };
