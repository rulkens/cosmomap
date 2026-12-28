/** The committed weights (`tools/galaxy-dust/dustNet/exportWeights.py`), in the static shell. */
export const DUST_NET_WEIGHTS_URL = '/lut/dustNet.bin';
export const DUST_NET_WEIGHT_COUNT = 23452;

/** First vec4 of each of the six layers in the weights. */
export const DUST_NET_LAYER_BASES = [0, 438, 1740, 3042, 4344, 5646] as const;

/** The network's cost per coarse cell of each pass, in multiply-adds (the small ones estimated). */
export const DUST_NET_PASS_COST = {
  logColumn: 100,
  contrast: 100,
  inputs: 150,
  convIn: 1728,
  convHidden: 5184,
  convOut: 864,
  refine: 50,
} as const;

/** Multiply-adds per submit, one submit a frame: about 1 ms on a laptop GPU. */
export const DUST_NET_SUBMIT_COST = 4e8;

/** Uniform slots, one per dispatch of a build; 256 bytes is WebGPU's offset alignment. */
export const DUST_NET_SLOTS = 256;
export const DUST_NET_SLOT_STRIDE = 256;
