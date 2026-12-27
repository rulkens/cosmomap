/**
 * Risk: the light map loses or doubles flux, turns or mirrors the photo, or makes up structure past
 * the edge of what was measured; an edit of the warp or the bulge rebuilds it.
 */
import { describe, expect, it } from 'vitest';
import { LIGHT_MAP_REACH } from '../../../../../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import type { GalaxyLightGuide } from '../../../../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { galaxyMapsOf } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/galaxyMapsOf';
import { mapCentreOf } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapCentreOf';
import { mapKnotComponents } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapKnotComponents';
import { mapLightInputsOf } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapLightInputsOf';
import { mapLightOf } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapLightOf';
import type { MapLightInputs } from '../../../../../../../src/layers/milkyWay/field/mapModel/@types/MapLightInputs';
import type { Galaxy } from '../../../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../../../src/data/milkyWay/milkyWayGalaxyParams';
import { describeGalaxy } from '../../../../../../../src/services/engine/galaxyGenerator/shared/describeGalaxy';
import { unitsOfKpc } from '../../../../../../../src/utils/galaxy/unitsOfKpc';

const AZ = 8;
const RINGS = 32;
const RADIUS_KPC = 17.5;
const NO_DUST = { az: 1, rings: 1, column: new Float32Array(1), coverage: new Float32Array(1) };
const flat = new Array<number>(AZ * RINGS).fill(128);
const polar: GalaxyLightGuide = {
  az: AZ,
  rings: RINGS,
  rMin: 0.02,
  youngMax: 1,
  oldMax: 1,
  old: flat,
  young: flat,
};

const inputsOf = (
  guide: GalaxyLightGuide,
  youngShare = 0.5,
  measuredTo?: number,
): MapLightInputs => {
  const maps = galaxyMapsOf(guide, NO_DUST, [], { seed: 1, radiusKpc: RADIUS_KPC });
  return mapLightInputsOf({
    maps: measuredTo ? { ...maps, edge: { radius: measuredTo, beyond: 'fades' } } : maps,
    disc: { light: 1, youngShare, gr: 0.6 },
    seed: 1,
    radiusKpc: RADIUS_KPC,
  } as Galaxy);
};

const SIZE = 512;

/** An rgb9e5 texel's luminance. */
const lumaOf = (word: number) => {
  const scale = 2 ** ((word >>> 27) - 24);
  const channel = (shift: number) => ((word >>> shift) & 511) * scale;
  return 0.2126 * channel(0) + 0.7152 * channel(9) + 0.0722 * channel(18);
};

/** A young-layer texel's luminance: two amounts, stars and line light, each in a unit-luminance tint. */
const amountsOf = (word: number) =>
  2 ** ((word >>> 27) - 24) * ((word & 511) + ((word >>> 9) & 511));

/** The old layer's light along +x at a radius in guide radii. */
const along = (guide: GalaxyLightGuide, measuredTo?: number) => {
  const { mips } = mapLightOf(inputsOf(guide, 0.5, measuredTo));
  return (radius: number) => {
    const x = Math.floor((radius / (2 * LIGHT_MAP_REACH) + 0.5) * SIZE);
    return lumaOf(mips[0]![(SIZE / 2) * SIZE + x]!);
  };
};

describe('mapLightOf', () => {
  it("draws the disc's whole light inside the maps", () => {
    const { mips } = mapLightOf(inputsOf(polar));
    // The map is surface brightness: a flat disc's is its flux over its area.
    const centre = (SIZE / 2) * SIZE + SIZE / 2;
    const value = lumaOf(mips[0]![centre]!) + amountsOf(mips[0]![SIZE ** 2 + centre]!);
    const milkyWay = describeGalaxy(MILKY_WAY_GALAXY_PARAMS).luminosity;
    expect((value * Math.PI * unitsOfKpc(RADIUS_KPC) ** 2) / milkyWay).toBeCloseTo(1, 1);
  });

  // The photo tool writes azimuth as atan2(z, x); a mirrored or turned map would still look galactic.
  it('draws each cell at its azimuth', () => {
    const old = Array.from({ length: AZ * RINGS }, (_, cell) => (cell === 27 * AZ + 2 ? 255 : 20));
    const { mips } = mapLightOf(inputsOf({ ...polar, old, young: old.map(() => 0) }, 0));
    let brightest = { value: 0, x: 0, z: 0 };
    for (let i = 0; i < SIZE * SIZE; i++) {
      const value = lumaOf(mips[0]![i]!);
      const x = (i % SIZE) + 0.5 - SIZE / 2;
      const z = Math.floor(i / SIZE) + 0.5 - SIZE / 2;
      // The centre is as bright as its ring at every azimuth: look outside it.
      if (value > brightest.value && Math.hypot(x, z) > SIZE / 10) brightest = { value, x, z };
    }
    expect(Math.atan2(brightest.z, brightest.x)).toBeCloseTo((2.5 / AZ) * 2 * Math.PI, 0);
  });

  it('places a square map cell at its disc x and z', () => {
    const side = 16;
    // One clump right of the centre and towards negative z.
    const lit = 4 * side + 12;
    const old = Array.from({ length: side * side }, (_, cell) => (cell === lit ? 255 : 0));
    const guide = { grid: 'square' as const, az: side, rings: side, rMin: 0 };
    const young = old.map(() => 0);
    const { mips } = mapLightOf(inputsOf({ ...guide, youngMax: 1, oldMax: 1, old, young }, 0));
    let brightest = 0;
    for (let i = 1; i < SIZE * SIZE; i++) {
      if (lumaOf(mips[0]![i]!) > lumaOf(mips[0]![brightest]!)) brightest = i;
    }
    const onMap = (cell: number) => ((2 * cell) / side - 1) / (2 * LIGHT_MAP_REACH) + 0.5;
    expect((brightest % SIZE) / SIZE).toBeCloseTo(onMap(12.5), 1);
    expect(Math.floor(brightest / SIZE) / SIZE).toBeCloseTo(onMap(4.5), 1);
  });

  it("fades the disc out past the map's edge, with no step at it", () => {
    // A bright last ring, as sky residue or a cut frame leave them.
    const lit = Array.from({ length: AZ * RINGS }, (_, cell) => (cell >= 31 * AZ ? 255 : 128));
    const at = along({ ...polar, old: lit, young: lit });
    for (let radius = 0.95; radius < 1.15; radius += 0.02) {
      expect(at(radius + 0.02) / at(radius)).toBeLessThanOrEqual(1);
      expect(at(radius + 0.02) / at(radius), `at ${radius.toFixed(2)}`).toBeGreaterThan(0.4);
    }
    expect(at(1.28)).toBeLessThan(at(0.75) / 500);
  });

  // A map measured out to its radius must keep what it saw there, not the fitted fall.
  it('keeps an outer ring the map says it measured', () => {
    const ringed = Array.from({ length: AZ * RINGS }, (_, cell) =>
      Math.floor(cell / AZ) === 30 ? 255 : 100,
    );
    const guide = { ...polar, old: ringed, young: ringed };
    expect(along(guide, 1)(0.85)).toBeGreaterThan(2 * along(guide)(0.85));
  });

  // Past a measured rim nothing may be made up: rings or repeated arms there read as a mistake.
  it('only fades past a measured rim', () => {
    const ringed = Array.from({ length: AZ * RINGS }, (_, cell) =>
      Math.floor(cell / AZ) === 28 ? 255 : 100,
    );
    const at = along({ ...polar, old: ringed, young: ringed }, 1);
    for (let radius = 0.95; radius < 1.26; radius += 0.02) {
      expect(at(radius + 0.02), `at ${radius.toFixed(2)}`).toBeLessThanOrEqual(at(radius));
    }
  });

  // A young clump drawn as a knot as well as in its map would be lit twice.
  it('draws no knots but the regions', () => {
    const young = flat.map((_, cell) => (cell % 7 === 0 ? 255 : 40));
    const inputs = inputsOf({ ...polar, young });
    expect(inputs.regions.length).toBeGreaterThan(0);
    expect(mapLightOf(inputs).knots).toHaveLength(inputs.regions.length);
  });
});

describe('an edit outside the maps', () => {
  const bulge = {
    light: 0.2,
    radius: 0.05,
    flattening: 0.6,
    gr: 0.7,
    shells: [{ sigma: 1, share: 1, gr: 0 }],
  };
  const bar = { light: 0, length: 0, width: 0, height: 0, angle: 0, gr: 0, blobs: [] };

  it('a bigger bulge leaves the disc alone', () => {
    const maps = galaxyMapsOf(polar, NO_DUST, [], { seed: 1, radiusKpc: RADIUS_KPC });
    const galaxy = {
      maps,
      disc: { light: 1, youngShare: 0.5, gr: 0.6 },
      bulge,
      bar,
      seed: 1,
      radiusKpc: RADIUS_KPC,
    } as unknown as Galaxy;
    const bigger = { ...galaxy, bulge: { ...bulge, radius: 0.075 } };
    Object.values(mapLightInputsOf(bigger)).forEach((value, i) => {
      expect(value).toBe(Object.values(mapLightInputsOf(galaxy))[i]);
    });
    const light = (g: Galaxy) => {
      const [{ emission, inverseSigma }] = mapCentreOf(g) as [ReturnType<typeof mapCentreOf>[0]];
      return emission[1] / (inverseSigma[0] * inverseSigma[1] * inverseSigma[2]);
    };
    expect(light(bigger)).toBeCloseTo(light(galaxy), 6);
  });

  // Capped at the Milky Way's size, M104's and M87's bulges drew as flat discs.
  it('a big bulge stands as tall as its own flattening says', () => {
    const big = { ...bulge, radius: 0.3 };
    const [{ inverseSigma }] = mapCentreOf({ bulge: big, bar, radiusKpc: RADIUS_KPC }) as [
      ReturnType<typeof mapCentreOf>[0],
    ];
    expect(inverseSigma[0] / inverseSigma[1]).toBeCloseTo(bulge.flattening, 6);
  });

  it('a warp edit moves the knots outside its start', () => {
    const { knots } = mapLightOf(inputsOf({ ...polar, young: flat.map((_, i) => i % 255) }));
    const lifted = (height: number) =>
      mapKnotComponents(knots, { height, start: 0.5, twist: 0 }, 0.01, RADIUS_KPC);
    const flatKnots = lifted(0);
    const warped = lifted(0.1);
    const moved = warped.filter((knot, i) => knot.center[1] !== flatKnots[i]!.center[1]);
    expect(moved.length).toBeGreaterThan(0);
    for (const { center } of moved) {
      expect(Math.hypot(center[0], center[2])).toBeGreaterThan(0.5 * unitsOfKpc(RADIUS_KPC));
    }
  });
});
