/** Risk: a preset file with a hole or a wrong map opens, and something else fills it in. */
import { describe, expect, it } from 'vitest';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { parseGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { encodeGalaxyMap } from '../../../../../src/utils/galaxy/encodeGalaxyMap';

const grid = { kind: 'square', size: 4 } as const;
const map = encodeGalaxyMap(new Float32Array(16).fill(1), grid, 'light');
const parts = {
  disc: {
    light: 1,
    youngShare: 0.2,
    lineShare: 0.01,
    gr: 0.6,
    height: 0.02,
    warp: { height: 0, start: 0.7, twist: 0 },
  },
  bulge: { light: 0, radius: 0, flattening: 0.6, gr: 0, shells: [] },
  bar: { light: 0, length: 0, width: 0, height: 0, angle: 0, gr: 0, blobs: [] },
  halo: { light: 0.02, radius: 0.3, flattening: 0.6 },
  dust: { meanAv: 0.3, height: 0.01, rV: 2.3 },
  maps: {
    dust: map,
    old: map,
    young: map,
    lineLight: map,
    colour: map,
    regions: [],
    edge: { radius: 0.9, beyond: 'fades' },
    curves: [],
  },
} as const;
const document: GalaxyDocument = {
  version: 6,
  galaxy: {
    id: 'x',
    name: 'X',
    hubbleType: 'Irr',
    seed: 1,
    radiusKpc: 3,
    arms: [],
    ...parts,
    sources: Object.fromEntries(
      galaxyValueNames(parts).map((name) => [name, { kind: 'typical', from: 'test' }]),
    ) as GalaxyDocument['galaxy']['sources'],
  },
  look: DEFAULT_GALAXY_LOOK,
};
const read = (patch: (file: any) => void) => () => {
  const file = JSON.parse(serializeGalaxyDocument(document));
  patch(file);
  return parseGalaxyDocument(JSON.stringify(file));
};

describe('parseGalaxyDocument', () => {
  it('opens a look saved without stars with the default points', () => {
    const parsed = read((file) => delete file.look.map.stars)();
    expect(parsed.look.map.stars).toEqual(DEFAULT_GALAXY_LOOK.map.stars);
  });

  it('reads back what was written', () => {
    expect(parseGalaxyDocument(serializeGalaxyDocument(document))).toEqual(document);
  });

  it('names a missing value instead of defaulting it', () => {
    expect(read((file) => delete file.galaxy.disc.height)).toThrow('disc.height');
    expect(read((file) => delete file.galaxy.sources['dust.rV'])).toThrow('sources.dust.rV');
    expect(read((file) => delete file.look.map.quality.light)).toThrow('look.map.quality.light');
  });

  it('refuses a map of the wrong length', () => {
    expect(read((file) => (file.galaxy.maps.dust.bytes = btoa('abc')))).toThrow(
      'maps.dust: 16 bytes expected, 3 found',
    );
  });

  it('refuses an old preset with its version', () => {
    expect(() => parseGalaxyDocument('{"type":"galaxy-preset","version":4}')).toThrow('4');
  });

  it('refuses a type the old generators would draw as something else', () => {
    for (const type of ['barred', 'Im']) {
      expect(read((file) => (file.galaxy.hubbleType = type))).toThrow('hubbleType');
    }
  });

  it('refuses curves that cannot be paired with the maps', () => {
    const node = { angle: 0, radius: 0.5, width: 0.1, contrast: 1 };
    const curve = { id: 'arm-1', look: null, kind: 'arm', parent: null, significance: 1 };
    const one = { ...curve, nodes: [node, node] };
    expect(read((file) => (file.galaxy.arms = [one, one]))).toThrow('used twice');
    expect(read((file) => (file.galaxy.arms = [{ ...one, look: 'arm-9' }]))).toThrow('arm-9');
    expect(read((file) => (file.galaxy.arms = [{ ...one, parent: 'arm-3' }]))).toThrow('parent');
  });

  it('refuses what a model would divide by, walk for ever or cut away', () => {
    const node = { angle: 0, radius: 0.5, width: 0.1, contrast: 1 };
    const curve = { id: 'a', look: null, kind: 'arm', parent: null, significance: 1 };
    const arm = { ...curve, nodes: [node, node] };
    const shell = { sigma: 1, share: 1, gr: 0 };
    const bad: [(file: any) => void, string][] = [
      [(f) => (f.galaxy.radiusKpc = -3), 'radiusKpc: over 0 and at most 1000 expected, -3 found'],
      [(f) => (f.galaxy.disc.height = 0), 'disc.height: over 0 expected, 0 found'],
      [(f) => (f.galaxy.halo.radius = 0), 'halo.radius'],
      [(f) => (f.galaxy.bulge.shells = [shell]), 'bulge.radius'],
      [
        (f) => {
          f.galaxy.bulge = { ...f.galaxy.bulge, radius: 0.1, shells: Array(13).fill(shell) };
          f.galaxy.sources['bulge.shells'] = { kind: 'typical', from: 'test' };
        },
        '12 or fewer together expected, 13 found',
      ],
      [
        (f) =>
          (f.galaxy.maps.young = encodeGalaxyMap(
            new Float32Array(64),
            { kind: 'square', size: 8 },
            'light',
          )),
        'maps.young.grid: square 4 as maps.old, square 8 found',
      ],
      [(f) => (f.galaxy.maps.edge.radius = 0.05), 'maps.edge.radius'],
      [(f) => (f.look.map.quality.lightMapSize = 1000), 'look.map.quality.lightMapSize'],
      [(f) => (f.galaxy.arms = [{ ...arm, nodes: [node] }]), 'arms[0].nodes: 2 or more'],
      [
        (f) => (f.galaxy.arms = [{ ...arm, nodes: [node, { ...node, radius: -1 }] }]),
        'nodes[1].radius',
      ],
      [
        (f) =>
          (f.galaxy.arms = [
            { ...arm, parent: 'b' },
            { ...arm, id: 'b', parent: 'a' },
          ]),
        'leads back to itself',
      ],
    ];
    for (const [patch, message] of bad) expect(read(patch)).toThrow(message);
  });
});
