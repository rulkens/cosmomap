/** The sprites as a `GalaxyModel`: a frame once a cloud is resident, and a new one after release. */
import { describe, it, expect, vi } from 'vitest';
import { fakeGpuDevice } from '../../../../helpers/gpu/fakeGpuDevice';
import { createSpritesModel } from '../../../../../src/layers/milkyWay/models/sprites/createSpritesModel';
import { MILKY_WAY_CLOUD_TUNING_DEFAULTS } from '../../../../../src/services/engine/galaxyGenerator/v1/milkyWayCalibration';

/** Let the job's compile awaits and landing run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createSpritesModel', () => {
  it('has no frame until the cloud lands, and generates again after a release', async () => {
    const device = fakeGpuDevice();
    const submit = vi.fn<() => void>();
    device.queue.submit = submit as unknown as GPUQueue['submit'];
    const model = createSpritesModel(device, 'rgba16float');
    const sync = () => model.sync(MILKY_WAY_CLOUD_TUNING_DEFAULTS, [0, 0, 0]);

    expect(sync()).toEqual({ pending: true, frame: null });
    await settle();
    expect(sync()).toMatchObject({ pending: false, frame: expect.anything() });

    model.release();
    model.release();
    expect(sync().frame).toBeNull();
    await settle();
    expect(sync().frame).not.toBeNull();
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('drops a cloud that lands after release, and generates for the next sync', async () => {
    const device = fakeGpuDevice();
    const model = createSpritesModel(device, 'rgba16float');
    const sync = () => model.sync(MILKY_WAY_CLOUD_TUNING_DEFAULTS, [0, 0, 0]);

    sync();
    model.release();
    await settle();
    expect(sync().frame).toBeNull();
    await settle();
    expect(sync().frame).not.toBeNull();
  });
});
