import type { VolumeCodeCurve } from './VolumeCodeCurve';

/** How one channel's codes decode: `top` is the raw value code 255 stands for. */
export type VolumeChannelCoding = { readonly curve: VolumeCodeCurve; readonly top: number };
