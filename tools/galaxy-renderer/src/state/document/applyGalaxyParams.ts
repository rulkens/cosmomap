import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyMeasureName } from '../../../../../src/layers/milkyWay/document/@types/GalaxyMeasureName';
import type { GalaxyLook } from '../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { SpiralRecipe } from '../../../../../src/layers/milkyWay/document/@types/look/SpiralRecipe';
import type { ShapeValueName } from '../../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { namedCurves } from '../../../../../src/utils/galaxy/structure/curves/namedCurves';
import { fieldParamsOf } from '../../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { shapeRealOf } from '../../../../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { degToRad } from '../../../../../src/utils/math/degToRad';
import { countChanges } from '../../data/countChanges';
import { DEFAULT_SPIRAL_RECIPE } from '../../data/defaultSpiralRecipe';

// Radius first: every other size is written as a share of it.
const SIZES = [
  ['radius', 'radiusKpc'],
  ['diskThickness', 'disc.height'],
  ['bulgeSize', 'bulge.radius'],
  ['barStrength', 'bar.length'],
  ['warpStrength', 'disc.warp.angle'],
] as const satisfies readonly (readonly [string, ShapeValueName & GalaxyMeasureName])[];

const RECIPE_KEYS = {
  diskScaleLenFrac: 'scaleLength',
  bulgeFalloff: 'bulgeFalloff',
  irregularity: 'irregularity',
  youngStars: 'youngStars',
  metallicity: 'metallicity',
} as const;

/**
 * Writes the old generators' knobs back into the document they were read from (`fieldParamsOf`
 * is the reading). Only what differs is written, so handing back a whole bag after one change
 * moves one value and no size is rounded on the way. An arm knob replaces drawn curves with a
 * spiral recipe.
 */
export function applyGalaxyParams(
  galaxy: Galaxy,
  look: GalaxyLook,
  patch: Partial<GalaxyParams>,
): { readonly galaxy: Galaxy; readonly look: GalaxyLook } {
  const held = fieldParamsOf(galaxy, look.recipe, look.sprites.legacy);
  const changed = <T extends object>(next: T, now: T): Partial<T> =>
    Object.fromEntries(
      Object.entries(next).filter(
        ([key, value]) => value !== undefined && countChanges(value, now[key as keyof T]) > 0,
      ),
    ) as Partial<T>;
  const shared = changed(patch.shared ?? ({} as GalaxyParams['shared']), held.shared);
  const legacy = changed(patch.legacy ?? {}, held.legacy ?? {});

  let next = galaxy;
  let { recipe } = look;
  if (shared.seed !== undefined) next = { ...next, seed: shared.seed };
  for (const [key, name] of SIZES) {
    const value = shared[key];
    if (value === undefined) continue;
    next = GALAXY_MEASURES[name].write!(next, shapeRealOf(name, value, next.radiusKpc));
  }
  if (shared.barAngleDeg !== undefined) {
    next = { ...next, bar: { ...next.bar, angle: degToRad(shared.barAngleDeg) } };
  }
  const { warpTwist, warpStart } = shared;
  if (warpTwist !== undefined || warpStart !== undefined) {
    const warp = {
      ...next.disc.warp,
      twist: warpTwist ?? next.disc.warp.twist,
      start: warpStart ?? next.disc.warp.start,
    };
    next = { ...next, disc: { ...next.disc, warp } };
  }
  for (const [param, key] of Object.entries(RECIPE_KEYS)) {
    const value = shared[param as keyof typeof RECIPE_KEYS];
    if (value !== undefined) recipe = { ...recipe, [key]: value };
  }

  const spiral = Object.fromEntries(
    Object.entries(shared).filter(([key]) => key in DEFAULT_SPIRAL_RECIPE),
  ) as Partial<SpiralRecipe>;
  if (Object.keys(spiral).length > 0) {
    const from =
      recipe.arms.kind === 'spiral'
        ? recipe.arms
        : { kind: 'spiral' as const, ...DEFAULT_SPIRAL_RECIPE };
    recipe = { ...recipe, arms: { ...from, ...spiral } };
  }
  // A trace is the arms themselves, and is what the old generators draw them from.
  if (shared.tracedCurves) {
    next = { ...next, arms: namedCurves(shared.tracedCurves) };
    recipe = { ...recipe, arms: { kind: 'curves' } };
  }

  const sprites =
    Object.keys(legacy).length > 0
      ? { ...look.sprites, legacy: { ...look.sprites.legacy, ...legacy } }
      : look.sprites;
  const lookHeld = recipe === look.recipe && sprites === look.sprites;
  return { galaxy: next, look: lookHeld ? look : { ...look, recipe, sprites } };
}
