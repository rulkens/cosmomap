import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DustTransmitDef } from '../@types/DustTransmitDef';
import type { FieldFrameTextures } from '../@types/FieldFrameTextures';
import { DUST_MAP_READER_LAYOUT } from '../layouts/dustMapReaderLayout';

/** The dust map's four optical depths as per-slice RGB attenuation; with no dust it writes 1 everywhere. */
export const drawFieldDustTransmit: DrawFn<DustTransmitDef, [textures: FieldFrameTextures]> = (
  pass,
  renderer,
  textures,
) => {
  pass.setPipeline(renderer.pipelines.dustTransmit);
  pass.setBindGroup(
    0,
    bindGroup(renderer.device, DUST_MAP_READER_LAYOUT, {
      uniforms: renderer.resources.fieldUniforms,
      dustMapTex: textures.dustMap,
    }),
  );
  pass.draw(3);
};
