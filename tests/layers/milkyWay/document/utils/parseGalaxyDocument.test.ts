/** Risk: a preset file with a hole or a wrong map opens, and something else fills it in. */
import { generatesMaps } from '../../../../../src/layers/milkyWay/field/mapModel/utils/generatesMaps';
import { unpaintedMaps } from '../../../../../src/layers/milkyWay/document/utils/invent/unpaintedMaps';
import { packGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { describe, expect, it } from 'vitest';
import type { GalaxyMaps } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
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
    file: { name: 'x.maps.bin', wideBits: 12 },
    curves: [],
  },
} as const;
const document: GalaxyDocument = {
  version: 7,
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
const read = async (patch: (file: any) => void, maps: GalaxyMaps = document.galaxy.maps) => {
  const file = JSON.parse(serializeGalaxyDocument(document));
  patch(file);
  return parseGalaxyDocument(JSON.stringify(file), await packGalaxyMaps(maps));
};

describe('parseGalaxyDocument', () => {
  it('opens a look saved without stars with the default points', async () => {
    const parsed = await read((file) => delete file.look.map.stars);
    expect(parsed.look.map.stars).toEqual(DEFAULT_GALAXY_LOOK.map.stars);
  });

  it('reads back what was written', async () => {
    expect(await read(() => {})).toEqual(document);
  });

  it('opens a painted galaxy without a maps file', async () => {
    const node = { angle: 0, radius: 0.5, width: 0.1, contrast: 1 };
    const arm = { id: 'arm-1', look: null, kind: 'arm', parent: null, significance: 1 } as const;
    const arms = [{ ...arm, nodes: [node, node] }];
    const painted = {
      ...document,
      galaxy: { ...document.galaxy, arms, maps: unpaintedMaps(arms) },
    };
    const parsed = await parseGalaxyDocument(serializeGalaxyDocument(painted), null);
    expect(parsed).toEqual(painted);
    expect(generatesMaps(parsed.galaxy)).toBe(true);
  });

  it('names a missing value instead of defaulting it', async () => {
    await expect(read((file) => delete file.galaxy.disc.height)).rejects.toThrow('disc.height');
    await expect(read((file) => delete file.galaxy.sources['dust.rV'])).rejects.toThrow(
      'sources.dust.rV',
    );
    await expect(read((file) => delete file.look.map.quality.light)).rejects.toThrow(
      'look.map.quality.light',
    );
  });

  it('refuses a maps file of the wrong length', async () => {
    const short = { ...document.galaxy.maps, dust: { grid, codes: new Uint8Array(3) } };
    await expect(read(() => {}, short)).rejects.toThrow('maps file: 80 bytes expected, 67 found');
  });

  it('refuses a maps file named outside the folder of its document', async () => {
    await expect(read((file) => (file.galaxy.maps.file = '../x.maps.bin'))).rejects.toThrow(
      'bare file name',
    );
  });

  it('refuses an old preset with its version', async () => {
    const old = '{"type":"galaxy-preset","version":4}';
    await expect(parseGalaxyDocument(old, null)).rejects.toThrow('4');
  });

  it('refuses a type the old generators would draw as something else', async () => {
    for (const type of ['barred', 'Im']) {
      await expect(read((file) => (file.galaxy.hubbleType = type))).rejects.toThrow('hubbleType');
    }
  });

  it('refuses curves that cannot be paired with the maps', async () => {
    const node = { angle: 0, radius: 0.5, width: 0.1, contrast: 1 };
    const curve = { id: 'arm-1', look: null, kind: 'arm', parent: null, significance: 1 };
    const one = { ...curve, nodes: [node, node] };
    await expect(read((file) => (file.galaxy.arms = [one, one]))).rejects.toThrow('used twice');
    await expect(read((file) => (file.galaxy.arms = [{ ...one, look: 'arm-9' }]))).rejects.toThrow(
      'arm-9',
    );
    await expect(
      read((file) => (file.galaxy.arms = [{ ...one, parent: 'arm-3' }])),
    ).rejects.toThrow('parent');
  });

  it('refuses what a model would divide by, walk for ever or cut away', async () => {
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
    for (const [patch, message] of bad) await expect(read(patch)).rejects.toThrow(message);

    const wider = encodeGalaxyMap(new Float32Array(64), { kind: 'square', size: 8 }, 'light');
    const maps = { ...document.galaxy.maps, young: wider };
    const grown = (f: any) => (f.galaxy.maps.young.grid = wider.grid);
    await expect(read(grown, maps)).rejects.toThrow(
      'maps.young.grid: square 4 as maps.old, square 8 found',
    );
  });
});
