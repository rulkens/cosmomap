import type { DiscMark } from '../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../src/@types/galaxy/edit/DiscProjection';

/** One panel's projection. It can always draw and always read, so it never answers null. */
export type PanelFrame = Pick<DiscProjection, 'wrap'> & {
  readonly width: number;
  readonly height: number;
  readonly toScreen: (angle: number, radius: number) => readonly [number, number];
  readonly fromScreen: (x: number, y: number, near: DiscMark) => DiscMark;
};
