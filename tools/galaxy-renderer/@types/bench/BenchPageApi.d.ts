import type { ViewPose } from '../engine/ViewPose';
import type { BenchPose } from './BenchPose';
import type { BenchState } from './BenchState';
import type { SweepStepResult } from './SweepStepResult';
import type { RenderSettings } from '../engine/RenderSettings';

/** `window.bench` on `bench/page/`; every call ends settled. Binary results go up as blobs. */
export type BenchPageApi = {
  /** Applies the patches over the tool's defaults; returns how long the settle took. */
  apply(state: BenchState): Promise<number>;
  /**
   * Loads a preset file's text through a store, its maps from beside `path`; the page is that
   * galaxy's until it is reloaded.
   */
  preset(json: string, path: string): Promise<void>;
  /** Render settings over the loaded preset's. */
  patchRender(patch: Partial<RenderSettings>): Promise<void>;
  /** Draws each pose on a square canvas of `size` px and uploads RGBA8 as `<name>`. */
  shots(poses: readonly BenchPose[], size: number): Promise<void>;
  /**
   * As `shots` for a camera path: one live frame per pose after settling at the first, or
   * `settled` at every pose.
   */
  sequence(poses: readonly BenchPose[], size: number, settled: boolean): Promise<void>;
  /** As one of `shots`, plus the dust map as `<name>.dust` and a short timing. */
  sweepStep(name: string, pose: ViewPose, size: number): Promise<SweepStepResult>;
  /** Uploads the dust map at `pose` as `dust` (4 floats a pixel). */
  dust(pose: ViewPose, size: number): Promise<{ width: number; height: number }>;
  /** Uploads the ISM map as `map` (4 floats a texel). */
  exportMap(): Promise<{ width: number; height: number }>;
  /** One perf-harness run: ms per frame, a figure per repetition. */
  perf(pose: ViewPose): Promise<number[]>;
  armPoint(radius: number): [number, number, number];
  ismMapGrid(): { rMin: number; rMax: number; outerRadius: number };
};
