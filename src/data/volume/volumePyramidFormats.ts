import type { VolumePyramidFormats } from '../../@types/data/volume/VolumePyramidFormats';

/**
 * Preference order: the first row whose features the device has wins. A plain
 * `texture-compression-*` without its `-sliced-3d` partner does not allow a 3D texture.
 */
export const VOLUME_PYRAMID_FORMATS: VolumePyramidFormats = {
  r: [
    {
      format: 'astc6',
      gpuFormat: 'astc-6x6-unorm',
      blockEdge: 6,
      features: ['texture-compression-astc', 'texture-compression-astc-sliced-3d'],
      bricks: true,
      // Void extent, LDR, value 0.
      zeroBlock: new Uint8Array([
        0xfc, 0xfd, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 0, 0xff, 0xff,
      ]),
    },
    {
      format: 'bc4',
      gpuFormat: 'bc4-r-unorm',
      blockEdge: 4,
      features: ['texture-compression-bc', 'texture-compression-bc-sliced-3d'],
      bricks: true,
      zeroBlock: new Uint8Array(8),
    },
    {
      format: 'r8',
      gpuFormat: 'r8unorm',
      blockEdge: 1,
      features: [],
      bricks: true,
      zeroBlock: new Uint8Array(1),
    },
  ],
  rgba: [
    {
      format: 'astc6',
      gpuFormat: 'astc-6x6-unorm',
      blockEdge: 6,
      features: ['texture-compression-astc', 'texture-compression-astc-sliced-3d'],
      bricks: true,
      // Void extent, LDR, all four channels 0 (the single-channel block's alpha is 1).
      zeroBlock: new Uint8Array([
        0xfc, 0xfd, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 0, 0, 0,
      ]),
    },
    {
      format: 'bc7',
      gpuFormat: 'bc7-rgba-unorm',
      blockEdge: 4,
      features: ['texture-compression-bc', 'texture-compression-bc-sliced-3d'],
      bricks: true,
      // Mode 6 (the 0x40 bit) with everything at zero decodes to RGBA 0. An all-zero block names
      // a reserved mode, which basisu decodes to noise.
      zeroBlock: new Uint8Array([0x40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    },
    {
      format: 'rgba8',
      gpuFormat: 'rgba8unorm',
      blockEdge: 1,
      features: [],
      bricks: false,
      zeroBlock: new Uint8Array(4),
    },
  ],
};
