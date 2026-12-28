import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyMapGrid } from '../../../../src/@types/galaxy/GalaxyMapGrid';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { encodeGalaxyMap } from '../../../../src/utils/galaxy/encodeGalaxyMap';

const grid: GalaxyMapGrid = { kind: 'polar', columns: 4, rings: 32, rMin: 0.02 };
/** Light falling with scale length 0.25 of the radius. */
const disc = Float32Array.from({ length: 4 * 32 }, (_, cell) =>
  Math.exp(-(0.02 ** (1 - (Math.floor(cell / 4) + 0.5) / 32)) / 0.25),
);
const map = encodeGalaxyMap(disc, grid, 'light');

/** A log spiral of `pitchDeg`, starting at angle `from`. */
function spiral(
  id: string,
  kind: GalaxyArmCurve['kind'],
  from: number,
  pitchDeg: number,
): GalaxyArmCurve {
  const nodes = Array.from({ length: 20 }, (_, i) => ({
    angle: from + i * 0.2,
    radius: 0.2 * Math.exp(i * 0.2 * Math.tan((pitchDeg * Math.PI) / 180)),
    width: 0.04 + i * 0.001,
    contrast: 0.5,
  }));
  return { id, kind, look: null, parent: null, significance: 1, nodes };
}

const arms = [spiral('arm-1', 'arm', 0, 20), spiral('arm-2', 'arm', Math.PI, 20)];

/** A barred spiral of 30 kpc with every part present. */
export const barredGalaxy: Galaxy = {
  id: 'test',
  name: 'Test',
  hubbleType: 'SBb',
  seed: 7,
  radiusKpc: 30,
  disc: {
    light: 0.8,
    youngShare: 0.3,
    lineShare: 0.02,
    gr: 0.6,
    height: 0.01,
    warp: { height: 0.05, start: 0.6, twist: 0.3 },
  },
  bulge: {
    light: 0.15,
    radius: 0.05,
    flattening: 0.6,
    gr: 0.8,
    shells: [{ sigma: 1, share: 1, gr: 0 }],
  },
  bar: {
    light: 0.1,
    length: 0.25,
    width: 0.06,
    height: 0.02,
    angle: 0.4,
    gr: 0.75,
    blobs: [{ offset: 0, along: 1, across: 1, polar: 1, share: 1 }],
  },
  halo: { light: 0.02, radius: 0.4, flattening: 0.6 },
  arms,
  dust: { meanAv: 0.5, height: 0.004, rV: 3.1 },
  maps: {
    dust: map,
    old: map,
    young: map,
    lineLight: map,
    colour: map,
    regions: [],
    edge: { radius: 1, beyond: 'fades' },
    file: { name: 'barred.maps.bin', wideBits: 12 },
    curves: arms,
  },
  sources: {} as Galaxy['sources'],
};
