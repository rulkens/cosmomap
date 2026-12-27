import { destroyedRenderers } from '../../../../../services/gpu/destroyedRenderers';
import { destroyRenderer } from '../../../../../services/gpu/destroyRenderer';
import { createTextureResource } from '../../../../../services/gpu/resources/createTextureResource';
import { runTask } from '../../../../../services/taskPool/runTask';
import type { JobFn } from '../../../../../@types/rendering/JobFn';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { YoungClumpMaps } from '../../@types/YoungClumpMaps';
import { YOUNG_CLUMP_MIPS } from '../../data/youngClump.constants';
import { YOUNG_CLUMP_COLUMN_TEXTURE } from '../textures/youngClumpColumnTexture';
import { YOUNG_CLUMP_FIELD_TEXTURE } from '../textures/youngClumpFieldTexture';
import { createYoungClumpBakeRenderer } from '../youngClumpBakeRenderer';
import { bakeYoungClump } from './bakeYoungClump';

// Baked once a device, whichever renderer asks first.
const baked = new WeakMap<GPUDevice, Promise<YoungClumpMaps>>();

async function bake(device: GPUDevice): Promise<YoungClumpMaps> {
  const field = await runTask('youngClump');
  const renderer = createYoungClumpBakeRenderer(device);
  const maps = {
    field: createTextureResource(device, YOUNG_CLUMP_FIELD_TEXTURE, 'youngClump.field'),
    columns: createTextureResource(device, YOUNG_CLUMP_COLUMN_TEXTURE, 'youngClump.columns'),
  };
  try {
    await bakeYoungClump(renderer, field, maps);
  } finally {
    destroyRenderer(renderer);
  }
  return maps;
}

/**
 * The clumping textures into the Map renderer's. They arrive after the galaxy:
 * until then a read is 0, which both shaders take as no clumping.
 */
export const writeYoungClump: JobFn<MapDrawDef, [], void> = async (renderer) => {
  const { device, resources } = renderer;
  let maps;
  try {
    let pending = baked.get(device);
    if (!pending) baked.set(device, (pending = bake(device)));
    maps = await pending;
  } catch (error) {
    baked.delete(device); // the next Map entry builds it again
    console.warn('[galaxyField] the young clumping was not built', error);
    return;
  }
  if (destroyedRenderers.has(renderer)) return;
  const encoder = device.createCommandEncoder({ label: 'galaxy:youngClumpCopy' });
  const { youngClumpFieldTexture, youngClumpColumnTexture } = resources;
  const copy = (from: GPUTexture, to: GPUTexture, mipLevel: number) =>
    encoder.copyTextureToTexture({ texture: from, mipLevel }, { texture: to, mipLevel }, [
      from.width >> mipLevel,
      from.height >> mipLevel,
      from.depthOrArrayLayers >> mipLevel,
    ]);
  copy(maps.field, youngClumpFieldTexture, 0);
  for (let mip = 0; mip < YOUNG_CLUMP_MIPS; mip++) copy(maps.columns, youngClumpColumnTexture, mip);
  device.queue.submit([encoder.finish()]);
};
