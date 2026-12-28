import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { GalaxyFieldTuning } from '../../../../src/layers/milkyWay/field/mixture/@types/GalaxyFieldTuning';
import type { RenderSettings } from './RenderSettings';
import type { LodSettings } from './LodSettings';
import type { ViewPose } from './ViewPose';
import type { ExtraGalaxySpec } from '../../../../src/@types/galaxy/ExtraGalaxySpec';
import type { StructureUnder } from '../structure/StructureUnder';

/**
 * public API for the galaxy renderer engine. Owns the
 * WebGPU device, the generation compute pipelines, the render loop, and all
 * state mutations; consumed by the React bridge/matcher. `setParams` /
 * `setExtras` pack the generation UBO and dispatch the compute passes that
 * fill the GPU vertex buffers; their promises resolve once that work is
 * submitted to the shared queue — no CPU readback, since queue ordering
 * guarantees the buffers are filled before any later frame draws them.
 */
export type GalaxyEngineHandle = {
  setParams(params: GalaxyParams): Promise<void>; // pack UBO, dispatch generation compute
  setRender(patch: Partial<RenderSettings & LodSettings>): void; // live, no regen
  setFieldTuning(patch: Partial<GalaxyFieldTuning>): void; // live, rebuilds fieldMixture from cached geometry
  setView(pose: Partial<ViewPose>, snap?: boolean): void; // snap: skip the damping, for a deep-link boot
  setAutoRotate(on: boolean): void;
  setInsets(left: number, right: number): void; // CSS px of overlaid panels
  setExtras(specs: readonly ExtraGalaxySpec[]): Promise<void>; // replace all background galaxies
  step(now?: number): void; // one frame (headless / fit loop)
  sample(): Promise<{ mean: number; max: number; litPct: number; stars: number }>;
  grab(size?: number): Promise<{ S: number; data: Uint8ClampedArray }>; // see createOffscreenProbe
  getCamera(): ViewPose;
  /** The last frame's view-projection (world is the galaxy frame), null before the first. */
  getViewProj(): Float32Array | null;
  /** The galaxy Map draws, and its look; null draws it from the loose settings. */
  setDocument(galaxy: Galaxy | null, look: GalaxyLook): void;
  /** Draws one of the renderer's own maps over the picture; `'galaxy'` draws none. */
  setMapPreview(under: StructureUnder): void;
  dispose(): void;
};
