import type { Resourced } from '../../../../../@types/rendering/Resourced';
import { ensureBufferBytes } from '../../../../../services/gpu/resources/ensureBufferBytes';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { SplatDrawDef } from '../@types/SplatDrawDef';
import type { SplatIsmDef } from '../../@types/SplatIsmDef';
import type { FieldFrameTextures } from '../@types/FieldFrameTextures';
import { FIELD_SPLAT_LAYOUT } from '../layouts/fieldSplatLayout';

/** One instanced quad per emission component of the primary field. */
export const drawFieldSplat: DrawFn<
  SplatDrawDef,
  [ism: Resourced<SplatIsmDef>, textures: FieldFrameTextures, count: number]
> = (pass, renderer, ism, textures, count) => {
  const { device, resources } = renderer;
  pass.setPipeline(renderer.pipelines.fieldSplat);
  pass.setBindGroup(
    0,
    bindGroup(device, FIELD_SPLAT_LAYOUT, {
      uniforms: resources.fieldUniforms,
      comps: ensureBufferBytes(device, resources.fieldComps, 0),
      // A filtered sample: the transmit target has the dust map's size, not this pass's.
      dustTransmitSmp: resources.dustMapSampler,
      dustTransmitTex: textures.dustTransmit,
      // Only fieldSplat's two stages import renorm.wesl.
      armCloudRenorm: ism.resources.armCloudRenorm,
      spurCloudRenorm: ism.resources.spurCloudRenorm,
    }),
  );
  pass.draw(6, count);
};
