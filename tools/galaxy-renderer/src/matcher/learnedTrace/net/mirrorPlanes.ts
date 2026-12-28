import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';

/** Azimuth reversed. */
export function mirrorPlanes({ channels, width, height, data }: ArmNetPlanes): ArmNetPlanes {
  const out = new Float32Array(data.length);
  for (let row = 0; row < channels * height; row++)
    for (let x = 0; x < width; x++) out[row * width + x] = data[row * width + width - 1 - x]!;
  return { channels, height, width, data: out };
}
