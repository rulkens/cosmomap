import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { JobFn } from '../../../../../../@types/rendering/JobFn';
import type { NoiseVolumesDef } from '../../@types/NoiseVolumesDef';
import { compilePipeline } from '../../../../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import { bindGroupLayout } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayout';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import { NOISE_VOLUME_BAKES } from '../../data/noiseVolumeBakes.constants';
import { NOISE_VOLUME_NAMES } from '../../data/noiseVolumeNames.constants';
import { noiseVolumeTexture } from '../../utils/noiseVolumeTexture';
import { BAKE_VOLUME_LAYOUT } from '../layouts/bakeVolumeLayout';

/**
 * Fills the two noise volumes once, in an encoder of their own and never the frame's. Awaits
 * only the bake pipelines, skips a volume already resident, and drops out without allocating
 * when `signal` aborted while it waited (the field went off), so a late bake cannot resurrect
 * what `releaseNoiseVolumes` freed.
 */
export const bakeNoiseVolumes: JobFn<NoiseVolumesDef, [signal?: AbortSignal], void> = async (
  volumes,
  signal,
) => {
  const { device, pipelines: specs, resources } = volumes;
  const compiled = await Promise.all(
    NOISE_VOLUME_NAMES.map((name) => compilePipeline(device, specs[`${name}Bake`]).promise),
  );
  if (signal?.aborted) return;
  const encoder = device.createCommandEncoder({ label: 'galaxy:noiseVolumeBake' });
  NOISE_VOLUME_NAMES.forEach((name, i) => {
    if (noiseVolumeTexture(volumes, name) !== undefined) return;
    const { texture } = resourcesFor(device, resources.volumes, name);
    const { size, workgroupSize } = NOISE_VOLUME_BAKES[name];
    const pass = encoder.beginComputePass({ label: `galaxy:${name}BakePass` });
    pass.setPipeline(compiled[i] as GPUComputePipeline);
    pass.setBindGroup(0, bindGroup(device, BAKE_VOLUME_LAYOUT, { dst: texture }));
    const groups = size / workgroupSize;
    pass.dispatchWorkgroups(groups, groups, groups);
    pass.end();
  });
  device.queue.submit([encoder.finish()]);
};
