/** Risk: an invented galaxy misses a value, or ignores what was drawn for it. */
import { packGalaxyMaps } from '../../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { areUnpaintedMaps } from '../../../../../../src/layers/milkyWay/document/utils/invent/areUnpaintedMaps';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_LOOK } from '../../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { INVENTED_ARMS } from '../../../../../../src/layers/milkyWay/document/data/inventedArms.constants';
import { inventGalaxy } from '../../../../../../src/layers/milkyWay/document/utils/invent/inventGalaxy';
import { parseGalaxyDocument } from '../../../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { serializeGalaxyDocument } from '../../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { DRAWN_ARMS_USUAL_CONTRAST } from '../../../../../../src/layers/milkyWay/document/data/usualArmContrast.constants';
import { DRAWN_ARMS_MOST_REACH } from '../../../../../../src/layers/milkyWay/field/drawnArms/data/drawnArms.constants';
import { drawShapeValues } from '../../../../../../tools/galaxy-renderer/src/data/drawShapeValues';
import { decodeGalaxyMap } from '../../../../../../src/utils/galaxy/decodeGalaxyMap';
import { GALAXY_TYPES } from '../../../../../../tools/galaxy-renderer/src/data/galaxyTypes';
import { mapBrightnessOf } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapBrightnessOf';
import { mapLightOf } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapLightOf';
import {
  LIGHT_MAP_REACH,
  LIGHT_MAP_SIZE,
} from '../../../../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';

const packed = (name: string) =>
  gunzipSync(readFileSync(`tools/galaxy-renderer/src/data/${name}.bin`));
const library = {
  donors: JSON.parse(readFileSync('tools/galaxy-renderer/src/data/galaxyDonors.json', 'utf8'))
    .donors,
  irregulars: JSON.parse(packed('galaxyIrregulars').toString()).irregulars,
};

describe('inventGalaxy', () => {
  it('gives the same galaxy for the same seed', () => {
    expect(inventGalaxy('SBb', 7, {}, library)).toEqual(inventGalaxy('SBb', 7, {}, library));
  });

  it('gives a document the parser accepts for every type', async () => {
    for (const type of GALAXY_TYPES) {
      const found = inventGalaxy(type, 3, {}, library);
      const file = areUnpaintedMaps(found.maps) ? null : { name: 'x.maps.bin', wideBits: 12 };
      const galaxy = { ...found, maps: { ...found.maps, file } };
      const text = serializeGalaxyDocument({ version: 7, galaxy, look: DEFAULT_GALAXY_LOOK });
      const packed = file && (await packGalaxyMaps(galaxy.maps));
      expect((await parseGalaxyDocument(text, packed)).galaxy.hubbleType).toBe(type);
    }
  }, 30_000);

  // What is shown when the painting fails: halo, bulge and bar, at a finite brightness.
  it('leaves a spiral’s maps blank, and they still make a light map', () => {
    const { maps, disc, ...galaxy } = inventGalaxy('SBb', 7, {}, library);
    expect(decodeGalaxyMap(maps.old, 'light').every((value) => value === 0)).toBe(true);
    const { mips } = mapLightOf({ ...maps, ...disc, radiusKpc: galaxy.radiusKpc });
    expect(mips.every((level) => level.every((word) => (word & 0x7ffffff) === 0))).toBe(true);
    const parts = mapBrightnessOf({ ...galaxy, disc, maps });
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.every((part) => Number.isFinite(part.radial * part.light))).toBe(true);
  });

  it('gives an elliptical no disc light and no arms', () => {
    const { disc, bulge, arms } = inventGalaxy('E3', 5, {}, library);
    expect([disc.light, arms]).toEqual([0, []]);
    expect(bulge.light).toBeGreaterThan(0);
  });

  it('takes the drawn size as the galaxy’s own, and lengths as shares of it', () => {
    const galaxy = inventGalaxy('SBb', 3, { radiusKpc: 23, 'bar.length': 9.2 }, library);
    expect(galaxy.radiusKpc).toBe(23);
    expect(galaxy.bar.length).toBeCloseTo(0.4, 6);
  });
});

describe('inventGalaxy, the shapes Randomize rolls', () => {
  const rolled = (type: string, seed: number) =>
    inventGalaxy(type, seed, drawShapeValues(type, mulberry32(seed)), library);

  it('gives an elliptical a spheroid as wide as its own size, not a spiral’s bulge', () => {
    for (const seed of [1, 3, 7]) {
      // m87 is 0.32; the de Vaucouleurs effective radius the sizes are drawn from is 0.28.
      expect(rolled('E2', seed).bulge.radius).toBeGreaterThan(0.1);
    }
  });

  it('flattens an elliptical by its class', () => {
    expect(rolled('E0', 1).bulge.flattening).toBe(1);
    expect(rolled('E5', 1).bulge.flattening).toBeCloseTo(0.5, 6);
  });

  it('holds half of a lenticular’s disc light well inside the disc', () => {
    for (const seed of [4, 9]) {
      const map = rolled('S0', seed).maps.old;
      if (map.grid.kind !== 'polar') throw new Error('expected a polar map');
      const { columns, rings, rMin } = map.grid;
      const light = decodeGalaxyMap(map, 'light');
      // A cell's area goes as its radius squared on a log-polar grid.
      const byRing = Array.from({ length: rings }, (_, ring) => {
        const radius = rMin ** (1 - (ring + 0.5) / rings);
        const cells = light.subarray(ring * columns, (ring + 1) * columns);
        return { radius, light: cells.reduce((sum, value) => sum + value, 0) * radius ** 2 };
      });
      const half = byRing.reduce((sum, ring) => sum + ring.light, 0) / 2;
      let held = 0;
      // An exponential disc of the S4G scale lengths: half its light within about 0.25 of R.
      expect(byRing.find((ring) => (held += ring.light) >= half)!.radius).toBeLessThan(0.36);
    }
  });

  // A grand design's main arms stand above the median donor's, by so much and no more.
  it('keeps each arm’s crest within its class’s', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const { kind, nodes } of rolled('Sa', seed).arms) {
        // Without the two nodes the fade adds past a main arm's outer end.
        const outward = [...nodes].sort((a, b) => a.radius - b.radius);
        const traced = kind === 'arm' ? outward.slice(0, -2) : outward;
        const mean = traced.reduce((sum, node) => sum + node.contrast, 0) / traced.length;
        const most = kind === 'arm' ? INVENTED_ARMS.grandContrast.most : 1;
        expect(mean).toBeLessThan(most * DRAWN_ARMS_USUAL_CONTRAST + 1e-9);
      }
    }
  });

  it('fades an arm out past its donor’s end instead of stopping there', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const { kind, nodes } of rolled('Sb', seed).arms) {
        if (kind !== 'arm') continue;
        const [outer] = [nodes[0]!, nodes.at(-1)!].sort((a, b) => b.radius - a.radius);
        // An arm already at the disc's reach is left as traced.
        if (outer!.radius < DRAWN_ARMS_MOST_REACH - 1e-9) expect(Math.abs(outer!.contrast)).toBe(0);
      }
    }
  });

  it('gives no spiral a radius below its type’s smallest one in forty', () => {
    expect(inventGalaxy('SBc', 1, { radiusKpc: 1.6 }, library).radiusKpc).toBe(4.41);
    expect(inventGalaxy('Irr', 1, { radiusKpc: 1.6 }, library).radiusKpc).toBe(1.6);
  });

  it('gives a barred spiral a bar long enough to see', () => {
    for (let seed = 1; seed <= 12; seed++) {
      expect(rolled('SBb', seed).bar.length).toBeGreaterThanOrEqual(0.22);
      const draw = drawShapeValues('SBc', mulberry32(seed));
      const late = rolled('SBc', seed);
      expect(late.bar.length).toBeGreaterThanOrEqual(0.15);
      // Late types' bars are short; arms that start far out must not stretch one across the disc.
      const own = draw['bar.length']! / late.radiusKpc;
      expect(late.bar.length).toBeLessThanOrEqual(Math.max(own, 0.22));
    }
  });
});

describe('inventGalaxy, spheroids and floored values', () => {
  /** Light of a spheroid inside a tenth of its half-light radius: its concentration. */
  const central = (galaxy: ReturnType<typeof inventGalaxy>) =>
    galaxy.bulge.shells.reduce(
      (sum, { sigma, share }) => sum + share * (1 - Math.exp(-0.005 / sigma ** 2)),
      0,
    );

  it('concentrates a large elliptical’s light more than a small one’s', () => {
    const [small, large] = [3, 30].map((radiusKpc) =>
      inventGalaxy('E2', 1, { radiusKpc }, library),
    );
    expect(central(large!)).toBeGreaterThan(1.3 * central(small!));
  });

  it('gives a lenticular a compact bulge apart from its disc, even where none was drawn', () => {
    const galaxy = inventGalaxy(
      'S0',
      4,
      { radiusKpc: 14.5, 'disc.scaleLength': 1.5, 'bulge.lightShare': 0 },
      library,
    );
    const total = galaxy.disc.light + galaxy.bulge.light + galaxy.halo.light;
    expect(galaxy.bulge.light / total).toBeGreaterThanOrEqual(0.18);
    // NIRS0S: an S0 bulge's half-light radius is 0.2 of its disc's scale length.
    expect(galaxy.bulge.radius).toBeCloseTo((0.2 * 1.5) / 14.5, 6);
    expect(galaxy.sources['bulge.light']!.from).not.toBe('drawn');
  });

  // A break in the outer profile reads as the disc's round outline: what is drawn past 0.7 of
  // the radius must fall at much the same rate up to the radius.
  // A test a seed: together their light maps outrun a slow machine's time limit.
  const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
  it.each(SEEDS)('fades lenticular %i’s disc with no break in its slope', (seed) => {
    const { maps, disc, radiusKpc } = inventGalaxy(
      'S0',
      seed,
      drawShapeValues('S0', mulberry32(seed)),
      library,
    );
    const [map] = mapLightOf({ ...maps, ...disc, light: disc.light, radiusKpc }).mips;
    /** The ring's mean light, all channels of the light map's first layer. */
    const at = (radius: number) => {
      let sum = 0;
      for (let k = 0; k < 90; k++) {
        const angle = (k / 90) * 2 * Math.PI;
        const texel = (of: number) =>
          Math.floor(((radius * of) / (2 * LIGHT_MAP_REACH) + 0.5) * LIGHT_MAP_SIZE);
        const word = map![texel(Math.sin(angle)) * LIGHT_MAP_SIZE + texel(Math.cos(angle))]!;
        const channels = (word & 511) + ((word >>> 9) & 511) + ((word >>> 18) & 511);
        sum += 2 ** ((word >>> 27) - 24) * channels;
      }
      return sum;
    };
    const slopes = [0.7, 0.8, 0.9].map((from) => Math.log(at(from) / at(from + 0.1)));
    expect(Math.max(...slopes) / Math.min(...slopes)).toBeLessThan(1.8);
  });

  it('does not call a floored value drawn', () => {
    const galaxy = inventGalaxy('SBc', 1, { radiusKpc: 1.6, 'bar.length': 0.1 }, library);
    expect(galaxy.sources.radiusKpc!.from).not.toBe('drawn');
    expect(galaxy.sources['bar.length']!.from).not.toBe('drawn');
  });

  it('says when a lenticular’s drawn disc size was held inside the map', () => {
    const galaxy = inventGalaxy('S0', 4, { radiusKpc: 10, 'disc.scaleLength': 3 }, library);
    expect(galaxy.sources['maps.old']!.from).toContain('held inside the map');
    expect(galaxy.sources['bulge.radius']!.from).toContain('held inside the map');
    const small = inventGalaxy('S0', 4, { radiusKpc: 10, 'disc.scaleLength': 0.9 }, library);
    expect(small.sources['maps.old']!.from).not.toContain('held');
  });

  // A donor's bar is a traced outline: short blobs, wide, with up to 29% of the light.
  it('gives a barred galaxy a long flat bar, as the measured documents’ are', () => {
    for (const seed of [1, 5, 8, 9]) {
      const { bar, disc, bulge, halo, sources } = inventGalaxy(
        'SBb',
        seed,
        { radiusKpc: 15 },
        library,
      );
      const lit = disc.light * (1 + disc.lineShare) + bulge.light + bar.light + halo.light;
      expect(bar.width / bar.length).toBeCloseTo(0.18, 6);
      expect(bar.light / lit).toBeLessThanOrEqual(0.087 + 1e-9);
      expect(Math.max(...bar.blobs.map(({ offset }) => offset))).toBeCloseTo(0.66, 6);
      expect(sources['bar.blobs']!.from).toContain('measured');
    }
  });
});
