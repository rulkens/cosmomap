import { describe, expect, it } from 'vitest';
import { fakeGpuDevice } from '../../../../../../helpers/gpu/fakeGpuDevice';
import { createNoiseVolumesRenderer } from '../../../../../../../src/layers/milkyWay/splats/volumes/render/noiseVolumesRenderer';
import { bakeNoiseVolumes } from '../../../../../../../src/layers/milkyWay/splats/volumes/render/jobs/bakeNoiseVolumes';
import { noiseVolumeTexture } from '../../../../../../../src/layers/milkyWay/splats/volumes/utils/noiseVolumeTexture';
import { releaseNoiseVolumes } from '../../../../../../../src/layers/milkyWay/splats/volumes/utils/releaseNoiseVolumes';

describe('field noise volumes', () => {
  it('allocate nothing at create, bake both noise volumes once, and free them on release', async () => {
    const device = fakeGpuDevice();
    const volumes = createNoiseVolumesRenderer(device);
    expect(device.calls.createTexture).toHaveLength(0);

    await bakeNoiseVolumes(volumes);
    expect(device.calls.createTexture.map((d) => d.label)).toEqual([
      'noiseVolumes.volumes[dustNoise].texture',
      'noiseVolumes.volumes[warpNoise].texture',
    ]);
    expect(device.calls.passes).toHaveLength(2);
    expect(noiseVolumeTexture(volumes, 'dustNoise')).toBeDefined();

    await bakeNoiseVolumes(volumes);
    expect(device.calls.createTexture).toHaveLength(2);

    releaseNoiseVolumes(volumes);
    expect(noiseVolumeTexture(volumes, 'dustNoise')).toBeUndefined();
    expect(noiseVolumeTexture(volumes, 'warpNoise')).toBeUndefined();
  });

  it('allocates nothing when the field went off while the bake pipelines compiled', async () => {
    const device = fakeGpuDevice();
    const volumes = createNoiseVolumesRenderer(device);
    const off = new AbortController();
    const baking = bakeNoiseVolumes(volumes, off.signal);
    off.abort();
    await baking;
    expect(device.calls.createTexture).toHaveLength(0);
  });
});
