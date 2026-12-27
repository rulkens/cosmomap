import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import type { NebulaDef } from '../../@types/NebulaDef';
import type { NebulaDrawArgs } from '../../@types/NebulaDrawArgs';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { sizedBufferBinding } from '../../../../../services/gpu/resources/sizedBufferBinding';
import { UNIFORM_SLOT_STRIDE } from '../../../../../services/gpu/resources/uniformSlotStride';
import { JITTER_INDEX_WRAP } from '../../../../../services/gpu/renderers/volumeField/data/jitterIndexWrap.constants';
import { volumeRegionVariant } from '../../../../../services/gpu/renderers/volumeField/utils/volumeRegionVariant';
import { writeVolumeRegionUniforms } from '../../../../../services/gpu/renderers/volumeField/utils/writeVolumeRegionUniforms';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import { NEBULA_FIELD_LAYOUT } from '../layouts/nebulaFieldLayout';
import { NEBULA_REGION_LAYOUT } from '../layouts/nebulaRegionLayout';
import { NEBULA_UNIFORMS } from '../uniforms/nebulaUniforms';

/**
 * One sample of the march, added into the target at `weight`. Below weight 1 one decay triangle
 * first scales the target by (1 − weight), so it holds a running mean.
 */
export const drawNebula: DrawFn<NebulaDef, [args: NebulaDrawArgs]> = (pass, nebula, args) => {
  const { device, pipelines, resources } = nebula;
  const { volume, region, regionTexture, look, steps, weight } = args;
  const bound = region && regionTexture ? { region, texture: regionTexture } : null;
  const offset = args.viewSlot * UNIFORM_SLOT_STRIDE;
  writeUniformBuffer(
    device,
    resources.uniforms,
    NEBULA_UNIFORMS,
    {
      cam: { viewProj: args.viewProj, viewportPx: args.viewportPx, pxPerRad: args.pxPerRad },
      modelMatrix: volume.modelMatrix,
      invModelMatrix: volume.invModelMatrix,
      cameraPosWorld: args.cameraPosWorld,
      emissionTop: volume.emission.top,
      extinctionTop: volume.extinction.top,
      exposure: look.exposure,
      emissionScale: look.emissionScale,
      extinctionScale: look.extinctionScale,
      steps,
      jitterIndex: args.jitterIndex % JITTER_INDEX_WRAP,
      baseVoxelMpc: volume.placement.voxelSize,
      fade: args.fade,
    },
    offset,
  );

  // WebGPU's default blend constant is 0, which would erase the march.
  pass.setBlendConstant({ r: weight, g: weight, b: weight, a: weight });
  if (weight < 1) {
    pass.setPipeline(pipelines.decay);
    pass.draw(3);
  }
  if (bound) writeVolumeRegionUniforms(device, resources.regionUniforms, bound.region);
  const { cube } = resources;
  pass.setPipeline(pipelines[`march${volumeRegionVariant(bound?.region ?? null)}`]);
  pass.setVertexBuffer(0, cube.positions);
  pass.setIndexBuffer(cube.index, cube.indexFormat);
  pass.setBindGroup(
    0,
    bindGroup(device, NEBULA_FIELD_LAYOUT, {
      uniforms: sizedBufferBinding(resources.uniforms, NEBULA_UNIFORMS.size, offset),
      volume: volume.texture,
      volumeSampler: resources.volumeSampler,
      jitterMask: resources.jitterMask,
    }),
  );
  pass.setBindGroup(
    1,
    bindGroup(device, NEBULA_REGION_LAYOUT, {
      region: resources.regionUniforms,
      regionTex: bound?.texture ?? resources.regionPlaceholder,
      regionSampler: resources.regionSampler,
    }),
  );
  pass.drawIndexed(cube.indexCount);
};
