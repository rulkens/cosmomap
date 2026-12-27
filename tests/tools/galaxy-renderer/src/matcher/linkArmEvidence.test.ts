/** Linking on evidence drawn by hand: what a perfect network would say of two spiral arms. */
import { describe, expect, it } from 'vitest';

import {
  ARM_NET_COLUMNS,
  ARM_NET_MIN_RADIUS,
  ARM_NET_ROWS,
  ARM_NET_STEP_AZIMUTH,
  ARM_NET_STEP_LN,
} from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/learnedTrace.constants';
import { linkArmEvidence } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/linkArmEvidence';

const PITCH = (18 * Math.PI) / 180;
const crestAzimuth = (lnRadius: number, arm: number) =>
  (lnRadius - Math.log(0.2)) / Math.tan(PITCH) + arm * Math.PI;

function twoArmEvidence() {
  const width = ARM_NET_COLUMNS / 2;
  const height = ARM_NET_ROWS / 2;
  const plane = () => new Float32Array(width * height);
  const evidence = {
    width,
    height,
    arm: plane(),
    spur: plane(),
    offsetAzimuth: plane(),
    offsetLnRadius: plane(),
    logWidth: plane(),
    cos2: plane(),
    sin2: plane(),
    coverage: new Uint8Array(width * height).fill(1),
    contrast: new Float32Array(ARM_NET_COLUMNS * ARM_NET_ROWS),
  };
  // The crest's tilt in cells, which are not quite square.
  const tilt = Math.atan((Math.tan(PITCH) * ARM_NET_STEP_AZIMUTH) / ARM_NET_STEP_LN);
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      const lnRadius = Math.log(ARM_NET_MIN_RADIUS) + (2 * row + 1) * ARM_NET_STEP_LN;
      const radius = Math.exp(lnRadius);
      if (radius < 0.2 || radius > 0.85) continue;
      const gaps = [0, 1].map((arm) => {
        const d = crestAzimuth(lnRadius, arm) - (2 * col + 1) * ARM_NET_STEP_AZIMUTH;
        return Math.atan2(Math.sin(d), Math.cos(d)) / (2 * ARM_NET_STEP_AZIMUTH);
      });
      const along = Math.abs(gaps[0]!) < Math.abs(gaps[1]!) ? gaps[0]! : gaps[1]!;
      const heat = Math.exp(-((along * Math.sin(tilt)) ** 2) / 8);
      evidence.arm[i] = heat;
      evidence.offsetAzimuth[i] = along * Math.sin(tilt) ** 2;
      evidence.offsetLnRadius[i] = -along * Math.sin(tilt) * Math.cos(tilt);
      evidence.logWidth[i] = Math.log(0.1 / radius);
      evidence.cos2[i] = Math.cos(2 * tilt);
      evidence.sin2[i] = Math.sin(2 * tilt);
      evidence.contrast[2 * row * ARM_NET_COLUMNS + 2 * col] = heat;
    }
  return evidence;
}

describe('linkArmEvidence', () => {
  it('links each arm into one curve along its crest, with the local width', () => {
    const curves = linkArmEvidence(twoArmEvidence());
    expect(curves.map((c) => c.kind)).toEqual(['arm', 'arm']);
    for (const { nodes } of curves) {
      for (const { angle, radius, width } of nodes) {
        const off = Math.min(
          ...[0, 1].map((arm) => {
            const d = angle - crestAzimuth(Math.log(radius), arm);
            return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * radius * Math.sin(PITCH);
          }),
        );
        expect(off).toBeLessThan(0.02);
        expect(width).toBeCloseTo(0.1, 1);
      }
      expect(nodes[0]!.radius).toBeLessThan(0.26);
      expect(nodes.at(-1)!.radius).toBeGreaterThan(0.75);
    }
  });
});
