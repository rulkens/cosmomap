/**
 * randomGalaxyParams — port of the spike's `randomParams` method
 * (`Galaxy Renderer.dc.html`): draws a full random `GalaxyParams` by
 * picking a Hubble type by `RANDOM_TYPE_WEIGHTS`, then sampling every `PARAM_SPEC` key
 * uniformly in its `[min, max]` range and snapping to `step`; `drawGalaxyShape` then
 * replaces the measured shape values.
 *
 * The RNG is injected rather than reaching for `Math.random()` directly, so
 * the same call sequence is reproducible under test (and, at the UI layer,
 * under an entropy-seeded `mulberry32` for a normal "surprise me" click).
 * This mirrors the house rule that governs every pure function in this
 * package, model layer included: never own your own entropy source.
 */

import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import { drawGalaxyShape } from './drawGalaxyShape';
import { GALAXY_LEGACY_PARAM_KEYS } from './galaxyLegacyParamKeys';
import { PARAM_SPEC, type GalaxyParamKey } from './paramSpec';
import { RANDOM_TYPE_WEIGHTS } from './randomTypeWeights.constants';
import { randomWarp } from './randomWarp';
import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';

// PARAM_SPEC carries five keys — hii, dustRing, dustRingWidth,
// dustRingStrength, armStart — solely to give their sliders a range; the
// spike's own randomizer looped over its 26-key `SPEC` table and never
// touched any of them (armStart didn't exist in the spike at all). Skipping
// them here keeps the draw sequence for the original 26 keys identical to
// before PARAM_SPEC grew these entries, and leaves dustRing/dustRingWidth/
// dustRingStrength/armStart undefined in randomized output (hii still gets
// its explicit category-dependent draw below; armStart's undefined means the
// describeGalaxy point-of-use default of 1, unchanged from today).
export const SLIDER_ONLY_KEYS = new Set<string>([
  'hii',
  'dustRing',
  'dustRingWidth',
  'dustRingStrength',
  'armStart',
  // Drawn together by `randomWarp`: uniform draws would warp every disc hard.
  'warpStrength',
  'warpTwist',
]);

export function randomGalaxyParams(
  rng: () => number,
  opts: { readonly includeSize: boolean },
): GalaxyParams {
  let drawn = rng();
  const type = (RANDOM_TYPE_WEIGHTS.find(([, weight]) => (drawn -= weight) < 0) ?? ['Irr'])[0]!;

  // Mutable accumulators mirror the spike's `for (const k in SPEC)` loop —
  // the PARAM_SPEC key set isn't known until iterated, so a literal object
  // isn't practical here. Each key's DRAW happens in PARAM_SPEC's declared
  // order regardless of which bag it lands in — only the destination is
  // bag-routed, so the rng() call sequence is unchanged from the flat shape.
  const sharedOut: Record<string, number> = {};
  const legacyOut: Record<string, number> = {};
  for (const key of Object.keys(PARAM_SPEC) as GalaxyParamKey[]) {
    if (!opts.includeSize && (key === 'radius' || key === 'starCount')) continue;
    if (SLIDER_ONLY_KEYS.has(key)) continue;
    const { min, max, step } = PARAM_SPEC[key]!;
    let value = min + rng() * (max - min);
    if (step) value = Math.round(value / step) * step;
    const clamped = Math.min(max, Math.max(min, value));
    const isLegacy = (GALAXY_LEGACY_PARAM_KEYS as ReadonlySet<string>).has(key);
    (isLegacy ? legacyOut : sharedOut)[key] = clamped;
  }

  Object.assign(sharedOut, randomWarp(rng, classifyHubbleType(type)));

  // hii is a slider-only PARAM_SPEC key (skipped above), so this explicit,
  // unstepped draw — matching the spike's randomizer — is the
  // only place hii gets a value, with the irregular category's tighter
  // [0, 0.5] cap that PARAM_SPEC's single [0, 2] range can't express. hii
  // is a `legacy` field (v1 sprite-HII intensity).
  legacyOut.hii = classifyHubbleType(type) === 'irregular' ? rng() * 0.5 : rng() * 2;
  const seed = (rng() * 1e9) | 0;
  const asymSeed = (rng() * 1e9) | 0;
  const clumpSeed = (rng() * 1e9) | 0;
  const waveSeed = (rng() * 1e9) | 0;
  // Shape and size as the type's galaxies are measured, over the uniform draws above.
  const shape = drawGalaxyShape(type, rng);
  const { radius, ...shapeShared } = shape.shared;

  // No dust/starFormation draw: both live on `GalaxyFieldTuning`, which is
  // scene-wide rather than per-galaxy, so a "randomize this galaxy" click has
  // nothing left to roll for either — every background extra shares the one
  // scene-wide look instead of rolling its own.
  return {
    type,
    shared: {
      ...sharedOut,
      ...shapeShared,
      ...(opts.includeSize && { radius }),
      seed,
      asymSeed,
      clumpSeed,
      waveSeed,
    },
    legacy: { ...legacyOut, ...shape.legacy },
  };
}
