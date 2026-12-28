import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DustPresentDef } from '../@types/DustPresentDef';
import type { SplatTextures } from '../@types/SplatTextures';
import { DUST_MAP_READER_LAYOUT } from '../layouts/dustMapReaderLayout';

/** The JWST dust view: a fullscreen triangle over the dust map's column. */
export const drawDustPresent: DrawFn<DustPresentDef, [textures: SplatTextures]> = (
  pass,
  renderer,
  textures,
) => {
  pass.setPipeline(renderer.pipelines.dustPresent);
  pass.setBindGroup(
    0,
    bindGroup(renderer.device, DUST_MAP_READER_LAYOUT, {
      uniforms: renderer.resources.splatUniforms,
      dustMapTex: textures.dustMap,
    }),
  );
  pass.draw(3);
};
