import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import type { MilkyWayCloudDef } from '../../@types/MilkyWayCloudDef';
import type { MilkyWayCloudBuffers } from '../../@types/MilkyWayCloudBuffers';
import type { MilkyWayCloudTuning } from '../../../../../../@types/settings/MilkyWayCloudTuning';
import type { GalaxyView } from '../../../@types/GalaxyView';
import { drawMilkyWayCloudStars } from '../draw/drawMilkyWayCloudStars';
import { MILKY_WAY_AGGREGATE_TARGET } from '../milkyWayAggregateTarget';

/**
 * The ADDITIVE star pass into the reduced-resolution `mw-aggregate` (why in
 * `milkyWayAggregateTarget.ts`). `stars.wesl` clamps each sprite in pixels OF THE TARGET BEING
 * RENDERED, so the viewport is that target's size, and a target spanning the same frustum in
 * fewer rows scales the focal term with its height.
 */
export const encodeSpritesStars: EncodeFn<
  MilkyWayCloudDef,
  [view: GalaxyView, tuning: MilkyWayCloudTuning, buffers: MilkyWayCloudBuffers]
> = (encoder, cloud, view, tuning, buffers) => {
  const { width, height } = view.targets.sizeOf(MILKY_WAY_AGGREGATE_TARGET.id);
  const pass = encoder.beginRenderPass({
    label: 'mw-aggregate',
    colorAttachments: [
      {
        view: view.targets.viewOf(MILKY_WAY_AGGREGATE_TARGET.id),
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: 'clear',
        storeOp: 'store',
      },
    ],
    timestampWrites: view.timestampWrites?.('stars', true),
  });
  drawMilkyWayCloudStars(pass, cloud, {
    vp: view.viewProj,
    viewportPx: [width, height],
    pxPerRad: view.pxPerRad * (height / view.canvasSizePx[1]),
    camPosModel: view.camera.eye,
    model: view.model,
    fadeAlpha: view.fade,
    tuning,
    buffers,
  });
  pass.end();
};
