/** Risk: one failed worker build leaves every later Map without its stars' block. */
import { expect, it, vi } from 'vitest';
import { YOUNG_CLUMP_MIPS } from '../../../../../../src/layers/milkyWay/field/data/youngClump.constants';
import { createMapDrawRenderer } from '../../../../../../src/layers/milkyWay/field/render/mapDrawRenderer';
import { writeStarBlock } from '../../../../../../src/layers/milkyWay/field/render/jobs/writeStarBlock';
import { writeYoungClump } from '../../../../../../src/layers/milkyWay/field/render/jobs/writeYoungClump';
import { runTask } from '../../../../../../src/services/taskPool/runTask';
import { fakeGpuDevice } from '../../../../../helpers/gpu/fakeGpuDevice';

vi.mock('../../../../../../src/services/taskPool/runTask', () => ({ runTask: vi.fn() }));

const FORMATS = { hdrFormat: 'rgba16float', dustMapFormat: 'rgba16float' } as const;

it('builds the block again after a failed build', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const writeTexture = vi.fn();
  const renderer = () =>
    ({ device: { queue: { writeTexture } }, resources: {} }) as unknown as Parameters<
      typeof writeStarBlock
    >[0];
  vi.mocked(runTask).mockRejectedValueOnce(new Error('worker died'));
  await writeStarBlock(renderer());
  expect(writeTexture).not.toHaveBeenCalled();
  vi.mocked(runTask).mockResolvedValueOnce(new Uint8Array(1) as never);
  await writeStarBlock(renderer());
  expect(writeTexture).toHaveBeenCalled();
  vi.restoreAllMocks();
});

it('bakes the clumping again after a failed build, and only once a device', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const device = fakeGpuDevice();
  const renderer = () => createMapDrawRenderer(device, FORMATS);
  const copies = () => device.calls.copies.filter((c) => c.method === 'copyTextureToTexture');
  vi.mocked(runTask).mockClear();
  vi.mocked(runTask).mockRejectedValueOnce(new Error('worker died'));
  await writeYoungClump(renderer());
  expect(copies()).toEqual([]);
  vi.mocked(runTask).mockResolvedValue({
    field: new Float32Array(1),
    weights: new Float32Array(1),
  } as never);
  await writeYoungClump(renderer());
  await writeYoungClump(renderer());
  expect(vi.mocked(runTask)).toHaveBeenCalledTimes(2);
  expect(copies()).toHaveLength(2 * (1 + YOUNG_CLUMP_MIPS));
  vi.restoreAllMocks();
});
