import type { Destroyable } from '../../rendering/Destroyable';

/** How far each orbit trail's highlight has faded in, keyed by the trail's pick id. */
export type TrailHighlightSubsystem = {
  readonly id: 'trailHighlight';

  /**
   * Once per frame: fades the `highlighted` pick ids toward 1 and every other toward 0, waking the
   * render scheduler on a transition, and returns this frame's blends (0..1). An absent id is 0.
   */
  update(highlighted: readonly number[], nowMs: number): ReadonlyMap<number, number>;

  /** True only while a fade is running (drives render-on-demand). */
  isAwake(nowMs: number): boolean;
} & Destroyable;
