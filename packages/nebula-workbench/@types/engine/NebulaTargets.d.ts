import type { Vec2 } from '@cosmomap/shared/src/@types/math/Vec2';
import type { BloomTargets } from '../../../../tools/@types/gpu/BloomTargets';

export type NebulaTargets = BloomTargets & {
  readonly sizePx: Vec2;
  /** The march's retained running mean, at the Layer's reduced size. */
  readonly marchTex: GPUTexture;
  readonly destroy: () => void;
};
