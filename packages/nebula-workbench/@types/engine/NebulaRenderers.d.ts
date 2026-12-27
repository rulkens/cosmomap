import type { BloomDef } from '../../../../src/@types/rendering/BloomDef';
import type { CompositorDef } from '../../../../src/@types/rendering/CompositorDef';
import type { Ready } from '../../../../src/@types/rendering/Ready';
import type { UpsampleDef } from '../../../../src/@types/rendering/UpsampleDef';
import type { NebulaDef } from '../../../../src/layers/nebulae/march/@types/NebulaDef';

export type NebulaRenderers = {
  readonly nebula: Ready<NebulaDef>;
  readonly over: Ready<UpsampleDef>;
  readonly bloom: Ready<BloomDef>;
  readonly compositor: Ready<CompositorDef>;
};
