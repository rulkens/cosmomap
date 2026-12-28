import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { RenderTargets } from '../../../../@types/rendering/RenderTargets';
import type { GalaxyCamera } from '../../splats/@types/GalaxyCamera';

/** One view of one galaxy, stated by the caller. */
export type GalaxyView = {
  /** In the galaxy's own frame. */
  readonly camera: GalaxyCamera;
  readonly viewProj: Float32Array;
  /** Places the galaxy in the frame `viewProj` projects. */
  readonly model: Float32Array;
  /** Of the canvas; a model scales it for a smaller target. */
  readonly pxPerRad: number;
  readonly canvasSizePx: Vec2;
  /** The caller's visibility alpha. */
  readonly fade: number;
  /** The model's own targets, by row id. */
  readonly targets: Pick<RenderTargets, 'viewOf' | 'sizeOf' | 'layerViewOf'>;
  /** The writes for one of the model's passes; `isLast` marks the one that ends the frame's encode. */
  readonly timestampWrites?: (
    pass: string,
    isLast: boolean,
  ) => GPURenderPassTimestampWrites | undefined;
};
