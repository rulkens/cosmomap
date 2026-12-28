import type { Resourced } from '../../../../../@types/rendering/Resourced';
import { ensureBufferBytes } from '../../../../../services/gpu/resources/ensureBufferBytes';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { SplatDrawDef } from '../@types/SplatDrawDef';
import type { SplatIsmDef } from '../../@types/SplatIsmDef';
import type { SplatTextures } from '../@types/SplatTextures';
import { SPLAT_LAYOUT } from '../layouts/splatLayout';

/** One instanced quad per emission component of the primary field. */
export const drawSplats: DrawFn<
  SplatDrawDef,
  [ism: Resourced<SplatIsmDef>, textures: SplatTextures, count: number]
> = (pass, renderer, ism, textures, count) => {
  const { device, resources } = renderer;
  pass.setPipeline(renderer.pipelines.splat);
  pass.setBindGroup(
    0,
    bindGroup(device, SPLAT_LAYOUT, {
      uniforms: resources.splatUniforms,
      comps: ensureBufferBytes(device, resources.splatComps, 0),
      // A filtered sample: the transmit target has the dust map's size, not this pass's.
      dustTransmitSmp: resources.dustMapSampler,
      dustTransmitTex: textures.dustTransmit,
      // Only splat's two stages import renorm.wesl.
      armCloudRenorm: ism.resources.armCloudRenorm,
      spurCloudRenorm: ism.resources.spurCloudRenorm,
    }),
  );
  pass.draw(6, count);
};
