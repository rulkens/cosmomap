import type { TargetFormatOptions } from '../../../../@types/rendering/TargetFormatOptions';
import type { NebulaRenderer } from '../@types/NebulaRenderer';
import { createRenderer } from '../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../services/gpu/rendererDef';
import { meshBuffers } from '../../../../services/gpu/resources/meshBuffers';
import { textureSpec } from '../../../../services/gpu/resources/textureSpec';
import { uniformBuffer } from '../../../../services/gpu/resources/uniformBuffer';
import {
  BLUE_NOISE_MASK_SIZE,
  BLUE_NOISE_MASK_SLICES,
} from '../../../../data/volume/blueNoiseMask';
import { VIEW_SLOT_COUNT } from '../../../../data/rendering/viewSlotCount.constants';
import { VOLUME_CUBE_CORNERS } from '../../../../services/gpu/renderers/volumeField/data/volumeCubeCorners.constants';
import { VOLUME_CUBE_INDICES } from '../../../../services/gpu/renderers/volumeField/data/volumeCubeIndices.constants';
import { volumeDecayPipeline } from '../../../../services/gpu/renderers/volumeField/render/pipelines/volumeDecayPipeline';
import { VOLUME_REGION_SAMPLER } from '../../../../services/gpu/renderers/volumeField/render/samplers/volumeRegionSampler';
import { VOLUME_SAMPLER } from '../../../../services/gpu/renderers/volumeField/render/samplers/volumeSampler';
import { VOLUME_REGION_UNIFORMS } from '../../../../services/gpu/renderers/volumeField/render/uniforms/volumeRegionUniforms';
import { NEBULA_UNIFORMS } from './uniforms/nebulaUniforms';
import { nebulaMarchPipeline } from './pipelines/nebulaMarchPipeline';

/**
 * nebulaRenderer: marches one nebula's box, gas emission and dust extinction from a single RGBA
 * volume (`shaders/nebula/`), into a retained target that holds the running mean. The nebula
 * workbench draws with it too, so it knows nothing of the app's frame.
 */
export function createNebulaRenderer(
  device: GPUDevice,
  { targetFormat }: TargetFormatOptions,
): NebulaRenderer {
  return createRenderer(
    device,
    rendererDef({
      label: 'nebula',
      pipelines: {
        march0: nebulaMarchPipeline({ targetFormat, region: 0 }),
        march1: nebulaMarchPipeline({ targetFormat, region: 1 }),
        march2: nebulaMarchPipeline({ targetFormat, region: 2 }),
        decay: volumeDecayPipeline({ targetFormat }),
      },
      resources: {
        cube: meshBuffers({ positions: VOLUME_CUBE_CORNERS, indices: VOLUME_CUBE_INDICES }),
        jitterMask: textureSpec({
          size: [BLUE_NOISE_MASK_SIZE, BLUE_NOISE_MASK_SIZE * BLUE_NOISE_MASK_SLICES],
          format: 'r8unorm',
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        }),
        uniforms: uniformBuffer(NEBULA_UNIFORMS.size, { slots: VIEW_SLOT_COUNT }),
        regionUniforms: uniformBuffer(VOLUME_REGION_UNIFORMS.size),
        regionPlaceholder: textureSpec({
          size: { width: 1, height: 1, depthOrArrayLayers: 1 },
          format: 'r8unorm',
          dimension: '3d',
          usage: GPUTextureUsage.TEXTURE_BINDING,
        }),
        volumeSampler: VOLUME_SAMPLER,
        regionSampler: VOLUME_REGION_SAMPLER,
      },
    }),
  );
}
