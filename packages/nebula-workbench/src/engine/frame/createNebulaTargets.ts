import type { Vec2 } from '@cosmomap/shared/src/@types/math/Vec2';
import { BLOOM_LEVELS, bloomScale } from '../../../../../src/data/bloomConstants';
import { NEBULA_TARGET_SCALE } from '../../../../../src/layers/nebulae/march/data/nebulaTargetScale.constants';
import { reducedTargetSize } from '../../../../../src/utils/gpu/reducedTargetSize';
import type { NebulaTargets } from '../../../@types/engine/NebulaTargets';

export function createNebulaTargets(
  device: GPUDevice,
  width: number,
  height: number,
): NebulaTargets {
  const target = (label: string, scale: number): GPUTexture =>
    device.createTexture({
      label: `nebula-workbench:${label}`,
      size: reducedTargetSize(width, height, scale),
      format: 'rgba16float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
  const marchTex = target('march', NEBULA_TARGET_SCALE);
  const sceneTex = target('hdr', 1);
  const bloomMips = Array.from({ length: BLOOM_LEVELS }, (_, level) =>
    target(`bloom${level}`, bloomScale(level)),
  );
  return {
    sizePx: [width, height],
    marchTex,
    sceneTex,
    bloomMips,
    bloomTexelSize: (level: number): Vec2 => {
      const mip = bloomMips[level]!;
      return [1 / mip.width, 1 / mip.height];
    },
    destroy: () => [marchTex, sceneTex, ...bloomMips].forEach((texture) => texture.destroy()),
  };
}
