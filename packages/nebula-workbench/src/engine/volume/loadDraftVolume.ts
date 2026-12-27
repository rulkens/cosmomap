import { cubeModelMatrices } from '../../../../../src/utils/math/cubeModelMatrices';
import { volumePyramidLevels } from '../../../../../src/utils/volume/volumePyramidLevels';
import { volumePyramidPlacement } from '../../../../../src/utils/volume/volumePyramidPlacement';
import type { NebulaVolume } from '../../../../../src/layers/nebulae/@types/NebulaVolume';
import type { NebulaVolumeSidecar } from '../../../../../src/layers/nebulae/@types/NebulaVolumeSidecar';

/** The draft's rgba8 levels, served by the dev endpoint, as the same volume the app's loader makes. */
export async function loadDraftVolume(
  device: GPUDevice,
  id: string,
  signal: AbortSignal,
): Promise<NebulaVolume> {
  const get = async (name: string): Promise<Response> => {
    // A re-bake rewrites these under the same names.
    const response = await fetch(`/api/nebula/${id}/draft/${name}`, { signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`draft ${name}: ${response.status}`);
    return response;
  };
  const geometry = (await (await get('sidecar.json')).json()) as NebulaVolumeSidecar;
  const levels = volumePyramidLevels(geometry, 2, 'rgba8unorm');
  const bytes = await Promise.all(
    levels.map(async ({ level }) => (await get(`L${level}.bin`)).arrayBuffer()),
  );
  const [width, height, depthOrArrayLayers] = levels[0]!.dims;
  const texture = device.createTexture({
    label: `nebula-draft-${id}`,
    size: { width, height, depthOrArrayLayers },
    mipLevelCount: levels.length,
    format: 'rgba8unorm',
    dimension: '3d',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  levels.forEach(({ mip, dims: [w, h, d] }, i) =>
    device.queue.writeTexture(
      { texture, mipLevel: mip },
      bytes[i]!,
      { bytesPerRow: w * 4, rowsPerImage: h },
      { width: w, height: h, depthOrArrayLayers: d },
    ),
  );
  const placed = volumePyramidPlacement(geometry, 2);
  const { emission, extinction } = geometry;
  return { texture, ...placed, ...cubeModelMatrices(placed.placement), emission, extinction };
}
