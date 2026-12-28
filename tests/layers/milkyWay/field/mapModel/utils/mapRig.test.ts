/**
 * Risk: a visitor who never opens Map pays for it (textures, compiles) or loses the Milky Way to
 * one of its pipelines, or Map's textures outlive Map.
 */
import { expect, it, vi } from 'vitest';
import { ensureMapRig } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/ensureMapRig';
import { releaseMapRig } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/releaseMapRig';
import { writeStarBlock } from '../../../../../../src/layers/milkyWay/field/render/jobs/writeStarBlock';
import { createFieldRig } from '../../../../../../src/layers/milkyWay/field/stages/utils/createFieldRig';
import { destroyedRenderers } from '../../../../../../src/services/gpu/destroyedRenderers';
import { ready } from '../../../../../../src/services/gpu/ready';
import { rendererFailed } from '../../../../../../src/services/gpu/rendererFailed';
import { fakeGpuDevice } from '../../../../../helpers/gpu/fakeGpuDevice';

vi.mock('../../../../../../src/layers/milkyWay/field/render/jobs/writeStarBlock', () => ({
  writeStarBlock: vi.fn(),
}));
vi.mock('../../../../../../src/layers/milkyWay/field/render/jobs/writeYoungClump', () => ({
  writeYoungClump: vi.fn(),
}));

const rigOn = (device: GPUDevice) =>
  createFieldRig(device, { hdrFormat: 'rgba16float', dustMapFormat: 'rgba16float' });
const MAP_RESOURCES = /^(mapDraw|dustColumn|dustNet|dustPatches)\./;

it('keeps Field drawable when every pipeline only Map has fails to compile', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const device = fakeGpuDevice();
  const rig = rigOn(device);
  const fieldOwn = () =>
    [rig.field, rig.ism, rig.placement, rig.volumes].map((r) => ready(device, r));
  const labels = () =>
    [...device.calls.createRenderPipelineAsync, ...device.calls.createComputePipelineAsync].map(
      (d) => d.label!,
    );
  device.compiles.hold();
  fieldOwn();
  const fieldLabels = new Set(labels());
  const made = () =>
    [...device.calls.createBuffer, ...device.calls.createTexture].map((d) => d.label ?? '');
  expect(made().filter((label) => MAP_RESOURCES.test(label))).toEqual([]);

  const maps = ensureMapRig(rig);
  const mapRenderers = [maps.draw, maps.column, maps.net, maps.patches];
  mapRenderers.forEach((r) => ready(device, r));
  for (const label of labels().filter((l) => !fieldLabels.has(l))) {
    await device.compiles.fail(label);
  }
  await device.compiles.release();

  expect(mapRenderers.map((r) => rendererFailed(device, r))).toEqual([true, true, true, true]);
  expect(fieldOwn().every(Boolean)).toBe(true);
  vi.restoreAllMocks();
});

it('makes Map once while it is drawn, destroys it on leaving and makes it anew', async () => {
  vi.mocked(writeStarBlock).mockClear();
  const rig = rigOn(fakeGpuDevice());
  const first = ensureMapRig(rig);
  expect(ensureMapRig(rig)).toBe(first);
  expect(writeStarBlock).toHaveBeenCalledTimes(1);

  let idle!: () => void;
  releaseMapRig(rig, new Promise<void>((resolve) => (idle = resolve)));
  expect([first.draw, first.column, first.net].every((r) => destroyedRenderers.has(r))).toBe(true);
  // A quilt under way still writes into its buffers.
  expect(destroyedRenderers.has(first.patches)).toBe(false);
  idle();
  await Promise.resolve();
  expect(destroyedRenderers.has(first.patches)).toBe(true);

  expect(ensureMapRig(rig)).not.toBe(first);
  expect(writeStarBlock).toHaveBeenCalledTimes(2);
});
