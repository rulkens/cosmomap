import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import type { GalaxyLibrary } from '../../../../src/layers/milkyWay/document/@types/GalaxyLibrary';
import { decodeGalaxyMap } from '../../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../../src/utils/galaxy/encodeGalaxyMap';
import type { GalaxyMeasurements } from '../../../../tools/galaxy-dust/@types/GalaxyMeasurements';
import { assembleGalaxy } from '../../../../tools/galaxy-dust/utils/assembleGalaxy';

const packed = (name: string): Uint8Array =>
  new Uint8Array(gunzipSync(readFileSync(`tools/galaxy-renderer/src/data/${name}.bin`)));
const library: GalaxyLibrary = {
  donors: JSON.parse(readFileSync('tools/galaxy-renderer/src/data/galaxyDonors.json', 'utf8'))
    .donors,
  irregulars: JSON.parse(new TextDecoder().decode(packed('galaxyIrregulars'))).irregulars,
};

const seed = { name: 'NGC 1', hubbleType: 'Sb' };
const height = (kind: 'measured' | 'published', value: number): GalaxyMeasurements => ({
  'disc.height': { value, unit: 'kpc', source: { kind, from: `a ${kind} height` } },
});
const extent: GalaxyMeasurements = {
  radiusKpc: { value: 14.2, unit: 'kpc', source: { kind: 'measured', from: 'the picture' } },
};
const assemble = (files: Record<string, GalaxyMeasurements>) =>
  assembleGalaxy('ngc1', seed, { 'extent.json': extent, ...files }, library).galaxy;

describe('assembleGalaxy', () => {
  it('a value measured twice stops the assembly and names both files', () => {
    expect(() =>
      assemble({ 'a.json': height('measured', 0.3), 'b.json': height('measured', 0.4) }),
    ).toThrow(/disc\.height.*a\.json and b\.json/);
  });

  it('published beats typical, measured beats published', () => {
    const published = assemble({ 'shape.json': height('published', 0.5) });
    expect(published.sources['disc.height']!.kind).toBe('published');
    const measured = assemble({
      'a.json': height('measured', 0.3),
      'shape.json': height('published', 0.5),
    });
    expect(measured.sources['disc.height']!.kind).toBe('measured');
    expect(measured.disc.height * 14.2).toBeCloseTo(0.3);
  });

  it("kpc becomes a share of this galaxy's radius", () => {
    const galaxy = assemble({ 'shape.json': height('published', 0.414) });
    expect(galaxy.disc.height).toBeCloseTo(0.0292, 4);
  });

  it('a galaxy nothing mapped holds no light or dust, marked invented', () => {
    const galaxy = assemble({});
    expect(galaxy.maps.dust.codes.every((code) => code === 0)).toBe(true);
    expect(galaxy.sources['maps.dust']!.kind).toBe('invented');
  });

  it("a steep disc whose trace found no arm gets its type's arms", () => {
    const grid = { kind: 'polar', columns: 1, rings: 16, rMin: 0.02 } as const;
    const source = { kind: 'measured', from: 'the picture' } as const;
    const ringed = (kind: 'light' | 'colour') => ({
      value: encodeGalaxyMap(new Float32Array(16).fill(0.5), grid, kind),
      source,
    });
    const galaxy = assemble({
      'photoLight.json': {
        'maps.old': ringed('light'),
        'maps.young': ringed('light'),
        'maps.colour': ringed('colour'),
        'disc.light': { value: 1, source },
      },
      'trace.json': { arms: { value: [], source } },
    });
    expect(galaxy.arms.length).toBeGreaterThan(0);
    expect(galaxy.sources.arms!.kind).toBe('invented');
    expect(galaxy.maps.curves).toBe(galaxy.arms);
  });

  it('a held young share stands over the type’s, and the disc’s light and lines keep their sum', () => {
    const { galaxy } = assembleGalaxy(
      'ngc1',
      { ...seed, youngShare: 0.1 },
      { 'extent.json': extent },
      library,
    );
    const free = assemble({});
    expect(galaxy.disc.youngShare).toBe(0.1);
    expect(galaxy.disc.light * (1 + galaxy.disc.lineShare)).toBeCloseTo(
      free.disc.light * (1 + free.disc.lineShare),
    );
  });

  it('gives a lenticular its published bar a shape', () => {
    const bar = { id: 'ngc1', lengthKpc: 2, angleDeg: 0, of: 'galaxy', share: 0.1 } as const;
    const { galaxy } = assembleGalaxy(
      'ngc1',
      { name: 'NGC 1', hubbleType: 'S0', bar: { ...bar, axisRatio: 0.5, from: 'a catalogue' } },
      { 'extent.json': extent },
      library,
    );
    expect(galaxy.bar.height).toBeGreaterThan(0);
  });

  it('draws no typical centre over a picture of the disc', () => {
    const grid = { kind: 'polar', columns: 32, rings: 16, rMin: 0.02 } as const;
    const source = { kind: 'measured', from: 'the picture' } as const;
    const flat = (kind: 'light' | 'colour') => ({
      value: encodeGalaxyMap(new Float32Array(32 * 16).fill(0.5), grid, kind),
      source,
    });
    const picture = {
      'maps.old': flat('light'),
      'maps.young': flat('light'),
      'maps.colour': flat('colour'),
      'disc.light': { value: 1, source },
    };
    const { galaxy, centre } = assembleGalaxy(
      'ngc1',
      seed,
      { 'extent.json': extent, 'photoLight.json': picture },
      library,
    );
    expect(galaxy.bulge.light).toBe(0);
    expect(galaxy.bar.light).toBe(0);
    expect(centre).toBeCloseTo(1);
  });

  it('the young-light file wins over the picture and the catalogue, and keeps their total', () => {
    const grid = { kind: 'polar', columns: 32, rings: 16, rMin: 0.02 } as const;
    const source = { kind: 'measured', from: 'a file' } as const;
    // Ripples round the ring average 1 whatever the cell areas, so both splits share `total`.
    const ripple = (turns: number, deep: number) =>
      Float32Array.from(
        { length: 32 * 16 },
        (_, i) => 1 + deep * Math.cos((2 * Math.PI * turns * (i % 32)) / 32),
      );
    const total = ripple(2, 0.5);
    const split = (young: Float32Array, share: number): GalaxyMeasurements => {
      const old = total.map((value, i) => (value - share * young[i]!) / (1 - share));
      return {
        'maps.young': { value: encodeGalaxyMap(young, grid, 'light'), source },
        'maps.old': { value: encodeGalaxyMap(old, grid, 'light'), source },
        'disc.youngShare': { value: share, source },
      };
    };
    const lines = (turns: number): GalaxyMeasurements => ({
      'maps.lineLight': { value: encodeGalaxyMap(ripple(turns, 1), grid, 'light'), source },
      'maps.regions': { value: [], source },
    });
    const hubble = { ...split(ripple(4, 0.9), 0.2), ...lines(8) };
    const galaxy = assemble({
      'photoLight.json': split(ripple(3, 0.9), 0.1),
      'lineLight.json': lines(5),
      'youngLight.json': hubble,
    });

    for (const map of ['young', 'old', 'lineLight', 'regions'] as const) {
      expect(galaxy.maps[map]).toEqual(hubble[`maps.${map}`]!.value);
    }
    expect(galaxy.disc.youngShare).toBe(0.2);
    const young = decodeGalaxyMap(galaxy.maps.young, 'light');
    const old = decodeGalaxyMap(galaxy.maps.old, 'light');
    total.forEach((value, i) => expect(0.2 * young[i]! + 0.8 * old[i]!).toBeCloseTo(value, 1));
  });

  it('light maps finer than the colour and line maps take those onto their own grid', () => {
    const source = { kind: 'measured', from: 'a file' } as const;
    const grid = (columns: number) =>
      ({ kind: 'polar', columns, rings: columns / 2, rMin: 0.02 }) as const;
    const flat = (columns: number) => ({
      value: encodeGalaxyMap(new Float32Array(columns ** 2 / 2).fill(1), grid(columns), 'light'),
      source,
    });
    const colour = Float32Array.from({ length: 32 * 16 }, (_, i) => (i % 32) / 32);
    const galaxy = assemble({
      'youngLight.json': { 'maps.old': flat(64), 'maps.young': flat(64) },
      'lineLight.json': { 'maps.lineLight': flat(32) },
      'photoLight.json': {
        'maps.colour': { value: encodeGalaxyMap(colour, grid(32), 'colour'), source },
      },
    });

    expect(galaxy.maps.colour.grid).toEqual(grid(64));
    expect(galaxy.maps.lineLight.grid).toEqual(grid(64));
    const fine = decodeGalaxyMap(galaxy.maps.colour, 'colour');
    const coarse = decodeGalaxyMap(encodeGalaxyMap(colour, grid(32), 'colour'), 'colour');
    expect(fine[3 * 64 + 9]).toBeCloseTo(coarse[1 * 32 + 4]!, 5);
  });

  it('a measured luminosity is what is left of the light after the dust', () => {
    const source = { kind: 'published', from: 'a magnitude' } as const;
    const galaxy = assemble({
      'magnitude.json': { luminosity: { value: 0.5, source } },
      'dust.json': { 'dust.meanAv': { value: 1, source } },
    });
    const { disc, bulge, bar, halo } = galaxy;
    expect(disc.light + bulge.light + bar.light + halo.light).toBeCloseTo(0.5 * 2.3);
  });
});
