import type { NebulaLook } from '../../../../src/@types/data/nebula/NebulaLook';

export type LookSliderSpec = {
  readonly key: keyof NebulaLook;
  readonly label: string;
  /** Shown in the slider's info tip. */
  readonly info?: string;
};
