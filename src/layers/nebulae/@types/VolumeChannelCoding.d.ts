import type { VolumeCodeCurve } from '../../../@types/data/volume/VolumeCodeCurve';

/** How one channel's codes decode: `top` is the raw value code 255 stands for. */
export type VolumeChannelCoding = { readonly curve: VolumeCodeCurve; readonly top: number };
