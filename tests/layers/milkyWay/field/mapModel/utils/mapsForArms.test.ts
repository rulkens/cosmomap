/**
 * Risk: an edit redraws the whole galaxy, puts a removed arm back, draws a new arm weak or smooth,
 * or leaves something behind once undone.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyMapGrid } from '../../../../../../src/@types/galaxy/GalaxyMapGrid';
import type { Galaxy } from '../../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { mapsForArms } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/mapsForArms';
import { decodeGalaxyMap } from '../../../../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../../../../src/utils/galaxy/encodeGalaxyMap';
import { sampleCurve } from '../../../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { splitCurve } from '../../../../../../src/utils/galaxy/structure/curves/splitCurve';
import { barredGalaxy } from '../../../document/barredGalaxy';

const [columns, rings, rMin] = [384, 96, 0.02];
const polar: GalaxyMapGrid = { kind: 'polar', columns, rings, rMin };
const radiusOf = (ring: number) => rMin ** (1 - (ring + 0.5) / rings);
const cellAt = (radius: number, angle: number) => {
  const ring = Math.floor((Math.log(radius / rMin) / -Math.log(rMin)) * rings);
  return ring * columns + Math.floor(((angle / (2 * Math.PI) + 1) % 1) * columns);
};

const arm = (id: string, from: number): GalaxyArmCurve => ({
  id,
  look: null,
  kind: 'arm',
  parent: null,
  significance: 1,
  nodes: Array.from({ length: 24 }, (_, i) => ({
    angle: from + i * 0.2,
    radius: 0.2 * Math.exp(i * 0.06),
    width: 0.04,
    contrast: 0.5,
  })),
});
const arms = [arm('arm-1', 0), arm('arm-2', Math.PI)];

/** A fading disc with fine grain, three times as bright on its two arms. */
const picture = (() => {
  const out = Float32Array.from({ length: columns * rings }, (_, cell) => {
    const r = radiusOf(Math.floor(cell / columns));
    return 0.2 * Math.exp(-r) * ((cell % 2) * 0.4 + 0.8);
  });
  const lit = new Set<number>();
  for (const { nodes } of arms) {
    for (const node of sampleCurve(nodes, 0.005)) {
      for (let dr = -0.02; dr <= 0.02; dr += 0.005) lit.add(cellAt(node.radius + dr, node.angle));
    }
  }
  for (const cell of lit) out[cell]! *= 3;
  return out;
})();
const map = encodeGalaxyMap(picture, polar, 'light');

const galaxy: Galaxy = {
  ...barredGalaxy,
  arms,
  sources: { ...barredGalaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } },
  maps: {
    ...barredGalaxy.maps,
    dust: map,
    old: map,
    young: map,
    lineLight: map,
    colour: encodeGalaxyMap(new Float32Array(columns * rings).fill(0.6), polar, 'colour'),
    regions: [],
    curves: arms,
  },
};

const node = arms[0]!.nodes[14]!;
/** Light over a few cells across a curve at `angle`, and its grain. */
const at = (bytes: Galaxy['maps']['old'], angle: number) => {
  const light = decodeGalaxyMap(bytes, 'light');
  const cells = Array.from({ length: 6 }, (_, i) => light[cellAt(node.radius, angle) + i - 3]!);
  const mean = cells.reduce((sum, v) => sum + v, 0) / cells.length;
  const grain = cells.slice(1).reduce((sum, v, i) => sum + Math.abs(v - cells[i]!), 0) / 5 / mean;
  return { mean, grain };
};
const byteAt = (maps: Galaxy['maps'], angle: number) =>
  atob(maps.old.bytes).charCodeAt(cellAt(node.radius, angle));

describe('mapsForArms', () => {
  it('gives the very maps for the curves they were measured with, cut or not', () => {
    expect(mapsForArms(galaxy.maps, structuredClone(arms), 0.2)).toBe(galaxy.maps);
    expect(mapsForArms(galaxy.maps, splitCurve(arms, 'arm-1', 8), 0.2)).toBe(galaxy.maps);
  });

  it('draws a new arm as strong as the others, with their grain, and nothing else', () => {
    const added = { ...arm('arm-3', Math.PI / 2), look: 'arm-1' };
    const made = mapsForArms(galaxy.maps, [...arms, added], 0.2);
    const [was, is] = [at(map, node.angle), at(made.old, node.angle + Math.PI / 2)];
    expect(is.mean / was.mean).toBeGreaterThan(0.75);
    expect(is.mean / was.mean).toBeLessThan(1.25);
    expect(is.grain).toBeGreaterThan(0.6 * was.grain);
    expect(byteAt(made, node.angle)).toBe(byteAt(galaxy.maps, node.angle));
    expect(made.curves.at(-1)).toBe(added);
  });

  it("leaves a removed arm's place as between the arms, and does not put the arm back", () => {
    const made = mapsForArms(galaxy.maps, arms.slice(1), 0.2);
    const between = at(map, node.angle + Math.PI / 2);
    const gone = at(made.old, node.angle);
    expect(gone.mean / between.mean).toBeLessThan(1.5);
    expect(gone.grain).toBeGreaterThan(0.6 * between.grain);
    expect(byteAt(made, node.angle + Math.PI)).toBe(byteAt(galaxy.maps, node.angle + Math.PI));
  });

  it('redraws a generated picture, on its square grid, the same way', () => {
    const size = 200; // a 10 kpc galaxy's generated map
    const square: GalaxyMapGrid = { kind: 'square', size };
    const at = (i: number) => ((i + 0.5) * 2) / size - 1;
    const cellOf = (radius: number, angle: number) => {
      const index = (v: number) => Math.floor(((v + 1) / 2) * size);
      return index(radius * Math.sin(angle)) * size + index(radius * Math.cos(angle));
    };
    const flat = Float32Array.from({ length: size * size }, (_, cell) => {
      const r = Math.hypot(at(cell % size), at(Math.floor(cell / size)));
      return r < 1 ? 0.2 * Math.exp(-r) * ((cell % 2) * 0.4 + 0.8) : 0;
    });
    const lit = new Set<number>();
    for (const { nodes } of arms) {
      for (const n of sampleCurve(nodes, 0.005)) {
        for (let dr = -0.02; dr <= 0.02; dr += 0.004) lit.add(cellOf(n.radius + dr, n.angle));
      }
    }
    for (const cell of lit) flat[cell]! *= 3;
    const drawn = encodeGalaxyMap(flat, square, 'light');
    const maps = { ...galaxy.maps, dust: drawn, old: drawn, young: drawn, lineLight: drawn };
    const colour = encodeGalaxyMap(new Float32Array(size * size).fill(0.6), square, 'colour');
    // the recipe's contrasts are the painter's units, far above the light's
    const painted = arms.map((curve) => ({
      ...curve,
      nodes: curve.nodes.map((n) => ({ ...n, contrast: 4 })),
    }));
    const recipe = { ...maps, colour, curves: painted };
    const made = mapsForArms(recipe, painted.slice(1), 0.2);

    const light = decodeGalaxyMap(made.old, 'light');
    const was = decodeGalaxyMap(drawn, 'light');
    // four cells along x, over the grain; a decode divides by the mean, so compare within one map
    const over = (v: Float32Array, angle: number) => {
      const c = cellOf(node.radius, angle);
      return (v[c - 2]! + v[c - 1]! + v[c]! + v[c + 1]!) / 4;
    };
    const [gone, kept, between] = [0, Math.PI, Math.PI / 2].map((a) => node.angle + a);
    expect(over(was, gone!) / over(was, between!)).toBeGreaterThan(2);
    expect(over(light, gone!) / over(light, between!)).toBeLessThan(1.5);

    const added = arm('arm-3', Math.PI / 2);
    const drawnArm = {
      ...added,
      look: 'arm-1',
      nodes: added.nodes.map((n) => ({ ...n, contrast: 3 })),
    };
    const more = decodeGalaxyMap(mapsForArms(recipe, [...painted, drawnArm], 0.2).old, 'light');
    expect(over(more, gone! + Math.PI / 2) / over(more, between! - Math.PI / 4)).toBeGreaterThan(
      1.8,
    );
  });
});
