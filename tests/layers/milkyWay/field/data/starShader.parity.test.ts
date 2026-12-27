import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  STAR_BLOCK_SIDE,
  STAR_BLOCK_SLOPES,
  STAR_BLOCK_STEP,
} from '../../../../../src/layers/milkyWay/field/data/starBlock.constants';
import {
  YOUNG_CLUMP_COLUMN_RANGE,
  YOUNG_CLUMP_DEPTH,
  YOUNG_CLUMP_FIELD_RANGE,
  YOUNG_CLUMP_MIPS,
  YOUNG_CLUMP_SIDE,
  YOUNG_CLUMP_TEXEL_PC,
} from '../../../../../src/layers/milkyWay/field/data/youngClump.constants';
import { starTintFromBpRp } from '../../../../../src/utils/color/starTintFromBpRp';
import { youngClumpField } from '../../../../../src/layers/milkyWay/field/render/utils/youngClumpField';
import { STAR_POINT_COUNT } from '../../../../../src/layers/milkyWay/field/data/starPointCount.constants';

const DIR = 'src/services/gpu/shaders/milkyWay/field';
const LUMA = [0.2126, 0.7152, 0.0722] as const;

/** The numbers of a WGSL const array, or of its vec3s flattened. */
function shaderArray(file: string, name: string): number[] {
  const source = readFileSync(`${DIR}/${file}`, 'utf8');
  const body = new RegExp(
    `const ${name}(?:: vec3<f32>)? = (?:array<[^(]*)?[^(]*\\(([^;]*)\\);`,
  ).exec(source)?.[1];
  if (body === undefined) throw new Error(`${file}: no const ${name}`);
  return (body.replace(/vec3<f32>/g, '').match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
}

function unitTint(bpRp: number): number[] {
  const tint = starTintFromBpRp(bpRp);
  const luma = tint[0] * LUMA[0] + tint[1] * LUMA[1] + tint[2] * LUMA[2];
  return [tint[0] / luma, tint[1] / luma, tint[2] / luma];
}

/** Mean of `of` over a draw of eight equal shares of BP-RP, as `starColour.wesl` draws. */
function drawnMean(shares: readonly number[], of: (bpRp: number) => number[]): number[] {
  let mean: number[] = [];
  const draws = 4000;
  for (let i = 0; i < draws; i++) {
    const at = Math.min(7, Math.max(0, (8 * (i + 0.5)) / draws - 0.5));
    const low = Math.min(Math.floor(at), 6);
    const value = of(shares[low]! + (shares[low + 1]! - shares[low]!) * (at - low));
    mean = value.map((v, c) => (mean[c] ?? 0) + v / draws);
  }
  return mean;
}

function shaderConst(file: string, name: string): number {
  const source = readFileSync(`${DIR}/${file}`, 'utf8');
  const value = new RegExp(`const ${name}: \\w+ = ([\\d.]+)u?;`).exec(source)?.[1];
  if (value === undefined) throw new Error(`${file}: no const ${name}`);
  return Number(value);
}

describe('star shaders agree with their host constants', () => {
  it('reads the block by the numbers it is generated with', () => {
    const read = (name: string) => shaderConst('stars/starBlock.wesl', name);
    expect([read('SIDE'), read('SLOPES'), read('STEP')]).toEqual([
      STAR_BLOCK_SIDE,
      STAR_BLOCK_SLOPES,
      STAR_BLOCK_STEP,
    ]);
  });

  it('reads the young clumping by the numbers it is baked with', () => {
    const read = (name: string) => shaderConst('stars/youngClump.wesl', name);
    const names = ['SIDE', 'DEPTH', 'TEXEL', 'MIPS', 'FIELD_RANGE', 'COLUMN_RANGE'];
    expect([...names, 'SLOPES', 'STEP'].map(read)).toEqual([
      YOUNG_CLUMP_SIDE,
      YOUNG_CLUMP_DEPTH,
      YOUNG_CLUMP_TEXEL_PC,
      YOUNG_CLUMP_MIPS,
      YOUNG_CLUMP_FIELD_RANGE,
      YOUNG_CLUMP_COLUMN_RANGE,
      STAR_BLOCK_SLOPES,
      STAR_BLOCK_STEP,
    ]);
  });

  // The textures are baked on the GPU, out of reach here: this holds only the field's mean,
  // levelled as `youngClumpBake.wesl` levels it. If it fails, the generated field moved, and
  // COLUMN_MEANS must be measured again from the baked texture too.
  it('blends young clump tiles about the mean of the baked field', () => {
    const { field } = youngClumpField();
    const side = YOUNG_CLUMP_SIDE;
    const code = (v: number) =>
      Math.round(255 * Math.sqrt(Math.sqrt(Math.min(1, v / YOUNG_CLUMP_FIELD_RANGE))));
    const stored = Uint8Array.from(field, code);
    let read = 0;
    for (let at = 0; at < stored.length; at++) {
      const x = at % side;
      const row = at - x;
      const next = row + (Math.floor(row / side) % side === side - 1 ? side - side * side : side);
      const [a, b] = [stored[at]!, stored[row + ((x + 1) % side)]!];
      const [c, d] = [stored[next + x]!, stored[next + ((x + 1) % side)]!];
      for (const u of [0.25, 0.75]) {
        for (const v of [0.25, 0.75]) {
          const low = a + (b - a) * u;
          read += ((low + (c + (d - c) * u - low) * v) / 255) ** 4;
        }
      }
    }
    const mean = (read * YOUNG_CLUMP_FIELD_RANGE) / (4 * stored.length);
    const baked = field.reduce((total, v) => total + code(v / mean), 0) / field.length / 255;
    expect(shaderConst('stars/youngClump.wesl', 'FIELD_MEAN')).toBeCloseTo(baked, 3);
  });

  // The stars' colours are shifted and scaled about these: a wrong one tints every point of
  // the galaxy off the light the composite takes out from under them.
  it('keeps the mean colour of the light the star colours replace', () => {
    const young = shaderArray('starColour.wesl', 'YOUNG_BP_RP');
    const nodes = [0, 1, 2, 3, 4].map((node) => young.slice(node * 8, node * 8 + 8));
    const drawn = [
      ...nodes,
      shaderArray('starColour.wesl', 'OLD_BP_RP'),
      shaderArray('starColour.wesl', 'CLUSTER_BP_RP'),
    ];
    const stored = [
      ...shaderArray('starColour.wesl', 'YOUNG_MEAN'),
      ...shaderArray('starColour.wesl', 'OLD_MEAN'),
      ...shaderArray('starColour.wesl', 'CLUSTER_MEAN'),
    ];
    drawn
      .flatMap((shares) => drawnMean(shares, (bpRp) => unitTint(bpRp)))
      .forEach((value, i) => expect(stored[i]).toBeCloseTo(value, 2));
    const blue = shaderArray('starColour.wesl', 'YOUNG_BLUE');
    nodes.forEach((shares, node) => {
      const [share] = drawnMean(shares, (bpRp) => [Math.min(1, Math.max(0, (0.6 - bpRp) / 0.3))]);
      expect(blue[node]).toBeCloseTo(share!, 2);
    });
  });

  it('sizes and lights a dot by the profile it paints', () => {
    const source = readFileSync('src/services/gpu/shaders/lib/starPhotometry.wesl', 'utf8');
    const read = (name: string) =>
      Number(new RegExp(`const ${name}: f32 = ([\\d.]+);`).exec(source)![1]);
    const edge = read('EDGE');
    const profile = (radius: number) => (Math.exp(-4 * radius * radius) - edge) / (1 - edge);
    expect(profile(read('STAR_GLOW_FWHM') / 2)).toBeCloseTo(0.5, 3);
    let light = 0;
    for (let i = 0; i < 1000; i++)
      light += profile((i + 0.5) / 1000) * 2 * Math.PI * (i + 0.5) * 1e-6;
    expect(read('K_GAUSS')).toBeCloseTo(light, 3);
  });

  it('draws one instance per cluster star and per star cell', () => {
    const grid = (name: string) => shaderConst('stars/starStatistics.wesl', name);
    const points = (name: string) => shaderConst('starPoints/vertex.wesl', name);
    let count = grid('CLUMP_SIDE') ** 2 * points('CLUSTERS') * points('CLUSTER_STARS');
    count += grid('STAR_LEVELS') * grid('STAR_SIDE') ** 2;
    expect(STAR_POINT_COUNT).toBe(count);
  });
});
