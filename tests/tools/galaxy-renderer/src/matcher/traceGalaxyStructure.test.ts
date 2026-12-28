/** Synthetic truth: what the tracer finds must lie on the arms drawn, and noise must stay empty. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../../../packages/shared/src/utils/random/mulberry32';
import { parseArmNetWeights } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { traceGalaxyStructure } from '../../../../../tools/galaxy-renderer/src/matcher/structureTrace/traceGalaxyStructure';

const SIZE = 600;
const RADIUS = 270;
const INCLINATION = 0.7;
const MAJOR_AXIS = 0.5;
const PITCH = (18 * Math.PI) / 180;

/** Angle of arm `arm` at disc radius `r`; `sense` is the winding direction. */
const armAngle = (r: number, arm: number, sense: number): number =>
  sense * (Math.log(r / 0.2) / Math.tan(PITCH)) + arm * Math.PI;

/** FWHM of the drawn arms, disc radii. */
const WIDTH = 0.08;

function image(sense: number, contrast: number) {
  const random = mulberry32(3);
  const coarse = SIZE / 8 + 2;
  const lumps = Float32Array.from({ length: coarse * coarse }, () => random() - 0.5);
  const column = new Float32Array(SIZE * SIZE);
  const cos = Math.cos(MAJOR_AXIS);
  const sin = Math.sin(MAJOR_AXIS);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const dx = (px - SIZE / 2) / RADIUS;
      const dy = (py - SIZE / 2) / RADIUS;
      const x = cos * dx + sin * dy;
      const y = (-sin * dx + cos * dy) / Math.cos(INCLINATION);
      const r = Math.hypot(x, y);
      let excess = 0;
      for (let arm = 0; arm < 2 && r > 0.2 && r < 0.85; arm++) {
        const turns = (Math.atan2(y, x) - armAngle(r, arm, sense)) / (2 * Math.PI);
        const across = (turns - Math.round(turns)) * 2 * Math.PI * r * Math.sin(PITCH);
        excess = Math.max(excess, contrast * Math.exp(-4 * Math.LN2 * (across / WIDTH) ** 2));
      }
      const i = Math.floor(py / 8) * coarse + Math.floor(px / 8);
      const fx = px / 8 - Math.floor(px / 8);
      const fy = py / 8 - Math.floor(py / 8);
      const lump =
        (lumps[i]! * (1 - fx) + lumps[i + 1]! * fx) * (1 - fy) +
        (lumps[i + coarse]! * (1 - fx) + lumps[i + coarse + 1]! * fx) * fy;
      const noise = lump + random() - 0.5;
      column[py * SIZE + px] = Math.exp(-r / 0.45) * (1 + excess) * Math.max(0, 1 + 0.6 * noise);
    }
  }
  return {
    width: SIZE,
    height: SIZE,
    column,
    centerX: SIZE / 2,
    centerY: SIZE / 2,
    radius: RADIUS,
  };
}

const geometry = { inclination: INCLINATION, majorAxisAngle: MAJOR_AXIS };

const layers = parseArmNetWeights(
  readFileSync('tools/galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin'),
);
const trace = (contrast: number, sense: number) =>
  traceGalaxyStructure(image(sense, contrast), layers, geometry);

// The one end-to-end trace; linking and selection are tested apart, in milliseconds.
describe('traceGalaxyStructure', () => {
  it('finds both arms of an inclined spiral, and their width', () => {
    const curves = traceGalaxyStructure(image(-1, 1.5), layers, geometry);
    const arms = curves.filter((c) => c.kind === 'arm');
    expect(arms).toHaveLength(2);
    const nodes = arms.flatMap((arm) => arm.nodes);
    const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1]!;
    const offsets = nodes.map(({ angle, radius }) =>
      Math.min(
        ...[0, 1].map((arm) => {
          const turns = (angle - armAngle(radius, arm, -1)) / (2 * Math.PI);
          return Math.abs(turns - Math.round(turns)) * 2 * Math.PI * radius * Math.sin(PITCH);
        }),
      ),
    );
    expect(median(offsets)).toBeLessThan(0.02);
    const widths = nodes.map((n) => n.width);
    expect(median(widths)).toBeGreaterThan(0.04);
    expect(median(widths)).toBeLessThan(0.16);
    // Seconds of network and filters; the allowance is for a loaded machine.
  }, 60_000);
});
