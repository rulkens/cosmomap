import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { mulberry32 } from '../../../../../packages/shared/src/utils/random/mulberry32';
import type { DustScoreImage } from '../../../../../tools/galaxy-renderer/@types/matcher/DustScoreImage';
import { compareDustDescriptors } from '../../../../../tools/galaxy-renderer/src/matcher/dustScore/compareDustDescriptors';
import { describeDustMap } from '../../../../../tools/galaxy-renderer/src/matcher/dustScore/describeDustMap';
import { dustColumnMapToScoreImage } from '../../../../../tools/galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { faceOnScoreImage } from '../../../../../tools/galaxy-renderer/bench/utils/faceOnScoreImage';
import { loadColumnMap } from '../../../../../tools/galaxy-renderer/bench/utils/loadColumnMap';
import { BENCH_POSE_GROUPS } from '../../../../../tools/galaxy-renderer/bench/benchPoses';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../src/data/milkyWay/milkyWayGalaxyParams';
import { outerRadiusOf } from '../../../../../src/services/engine/galaxyGenerator/shared/outerRadiusOf';

const SIZE = 300;
const CENTRE = 150;
const RADIUS = 150;
/** A third of the scoring default: a ninth of the pixels, for a fast suite. */
const COARSE = { workRadius: 150 };

function image(column: Float32Array): DustScoreImage {
  return { width: SIZE, height: SIZE, column, centerX: CENTRE, centerY: CENTRE, radius: RADIUS };
}

/** Short bright filaments, pitched 20 degrees off the tangent, on a faint floor. */
function filaments(): Float32Array {
  const random = mulberry32(7);
  const column = new Float32Array(SIZE * SIZE).fill(0.3);
  for (let n = 0; n < 700; n++) {
    const radius = RADIUS * Math.sqrt(random());
    const angle = 2 * Math.PI * random();
    const along = angle + Math.PI / 2 - 0.35;
    const x0 = CENTRE + radius * Math.cos(angle);
    const y0 = CENTRE + radius * Math.sin(angle);
    for (let y = Math.floor(y0) - 10; y <= y0 + 10; y++) {
      for (let x = Math.floor(x0) - 10; x <= x0 + 10; x++) {
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        const u = (x - x0) * Math.cos(along) + (y - y0) * Math.sin(along);
        const v = (y - y0) * Math.cos(along) - (x - x0) * Math.sin(along);
        column[y * SIZE + x]! += Math.exp(-(u * u) / 32 - (v * v) / 2);
      }
    }
  }
  return column;
}

/** Two thin smooth spiral arms inside 0.65 of the disc: the shape of an early default render. */
function thinArms(): Float32Array {
  return Float32Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = (i % SIZE) - CENTRE;
    const y = Math.floor(i / SIZE) - CENTRE;
    const r = Math.hypot(x, y) / RADIUS;
    const phase = Math.atan2(y, x) - 4 * Math.log(Math.max(r, 0.05));
    return r < 0.65 ? 0.1 + 3 * Math.cos(phase) ** 40 : 0.05;
  });
}

const column = filaments();
const reference = describeDustMap(image(column), COARSE);
const score = (candidate: Float32Array) =>
  compareDustDescriptors(reference, describeDustMap(image(candidate), COARSE), 'character');

describe('dust map score', { timeout: 30_000 }, () => {
  it('ignores overall brightness', () => {
    expect(score(column.map((v) => 3 * v)).loss).toBeLessThan(0.01);
  });

  it('is far from a map with the same power spectrum but no bright filaments', () => {
    // Negation keeps every band's variance; only the higher-order shape changes.
    const mean = column.reduce((a, b) => a + b, 0) / column.length;
    expect(score(column.map((v) => Math.max(0, 2 * mean - v))).loss).toBeGreaterThan(5);
  });

  it('is far from two smooth arms where the reference is full of filaments', () => {
    expect(score(thinArms()).loss).toBeGreaterThan(10);
  });

  it('does not count pixel noise as fine structure', () => {
    const noisy = (sigma: number) => {
      const random = mulberry32(11);
      return describeDustMap(
        image(
          column.map(
            (v) =>
              v + sigma * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()),
          ),
        ),
        COARSE,
      );
    };
    // Faint noise is subtracted; noise that swamps a band marks it unusable.
    const faint = noisy(0.05);
    expect(faint.noiseShare[0]).toBeGreaterThan(0.02);
    expect(faint.contrast[0]! / reference.contrast[0]!).toBeCloseTo(1, 1);
    expect(noisy(0.4).usable[0]).toBe(false);
  });

  it('places a log-polar cell at its azimuth and radius', () => {
    const az = 8;
    const rings = 4;
    const cells = new Float32Array(az * rings);
    cells[2 * az + 1] = 1;
    // Cell (ring 2, az 1) of rMin .1..rMax 1: angle 1.5/8 turn, radius .1 * 10^(2.5/4) = .4217.
    const map = dustColumnMapToScoreImage({ az, rings, rMin: 0.1, rMax: 1, column: cells });
    const angle = (1.5 / 8) * 2 * Math.PI;
    const x = Math.round(map.centerX + 0.4217 * map.radius * Math.cos(angle));
    const y = Math.round(map.centerY + 0.4217 * map.radius * Math.sin(angle));
    expect(map.column[y * map.width + x]).toBeGreaterThan(0.97);
  });

  // Local data, not in git: M51's extracted dust against the default render of 2026-12-22,
  // which the score once passed as close.
  const m51 = 'data/raw/galaxy-dust/m51-optical/derived';
  const render = 'data/raw/galaxy-dust/checks/default-render-out-face.f32';
  it.skipIf(!existsSync(m51) || !existsSync(render))('rejects the early default render', () => {
    const bytes = readFileSync(render);
    const screen = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    const pose = BENCH_POSE_GROUPS.outside!.find((p) => p.name === 'out-face')!.pose;
    const candidate = faceOnScoreImage(screen, 900, pose, outerRadiusOf(MILKY_WAY_GALAXY_PARAMS));
    const truth = describeDustMap(dustColumnMapToScoreImage(loadColumnMap(m51)), COARSE);
    const described = describeDustMap(candidate, { ...COARSE, minBand: truth.minBand });
    expect(compareDustDescriptors(truth, described, 'character').loss).toBeGreaterThan(10);
  });
});
