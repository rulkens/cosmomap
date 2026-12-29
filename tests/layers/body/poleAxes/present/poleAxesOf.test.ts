import { describe, expect, it } from 'vitest';
import { poleAxesOf } from '../../../../../src/layers/body/poleAxes/present/poleAxesOf';
import { deriveBodyStates } from '../../../../../src/services/engine/frame/deriveBodyStates';
import { CONST_J2000 } from '../../../../../src/data/time/constJ2000';
import { SCALE_UNITS } from '../../../../../src/data/scaleUnits';
import { asSceneBodyId } from '../../../../../src/utils/scene/asSceneBodyId';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';

const PX_PER_RAD = 1000;
// Short side 900: the axis is whole up to 600 px of body and gone at 750.
const VIEWPORT_PX = [1600, 900] as const;

const sub = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec3): Vec3 => {
  const len = Math.hypot(...a);
  return [a[0] / len, a[1] / len, a[2] / len];
};
const positionOf = (id: string, simDays = CONST_J2000): Vec3 => [
  ...deriveBodyStates(simDays).get(asSceneBodyId(id))!.positionMpc,
];

/** The axis centred on `id`, seen from `offsetMpc` away from it. */
function axisSeenFrom(id: string, offsetMpc: number) {
  const centre = positionOf(id);
  const eyeMpc: Vec3 = [centre[0] + offsetMpc, centre[1], centre[2]];
  const axes = poleAxesOf({
    states: deriveBodyStates(CONST_J2000),
    eyeMpc,
    pxPerRad: PX_PER_RAD,
    viewportPx: VIEWPORT_PX,
    fades: new Map([[asSceneBodyId(id), { from: 0, to: 1, sinceMs: 0, blend: 1 }]]),
  });
  return axes[0];
}

describe('poleAxesOf', () => {
  it('earth’s tips lie 2 radii from its centre along the celestial pole', () => {
    const axis = axisSeenFrom('earth', 60_000 * SCALE_UNITS.KM_TO_MPC)!;
    const span = sub(axis.northRelEyeMpc, axis.southRelEyeMpc);
    // The eye is 60 000 km along +x, so the tips' midpoint is that far back.
    const [x, y, z] = [0, 1, 2].map((k) => (axis.northRelEyeMpc[k]! + axis.southRelEyeMpc[k]!) / 2);

    expect(Math.hypot(x! + 60_000 * SCALE_UNITS.KM_TO_MPC, y!, z!)).toBeLessThan(
      SCALE_UNITS.KM_TO_MPC,
    );
    expect(Math.hypot(...span) / SCALE_UNITS.KM_TO_MPC).toBeCloseTo(4 * 6371, 0);
    expect(unit(span)[2]).toBeCloseTo(1, 6);
  });

  it('uranus lies on its side', () => {
    const axis = axisSeenFrom('uranus', 250_000 * SCALE_UNITS.KM_TO_MPC)!;
    const spin = unit(sub(axis.northRelEyeMpc, axis.southRelEyeMpc));
    // The orbit normal from two places on the orbit, the Sun being the origin.
    const a = positionOf('uranus');
    const b = positionOf('uranus', CONST_J2000 + 1000);
    const normal = unit([
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ]);
    const tiltDeg =
      (Math.acos(spin[0] * normal[0] + spin[1] * normal[1] + spin[2] * normal[2]) * 180) / Math.PI;

    // Published: 97.8° about the spin's sense, 82.2° to the IAU north pole.
    expect(Math.min(Math.abs(tiltDeg - 97.8), Math.abs(tiltDeg - 82.2))).toBeLessThan(1);
  });

  it('saturn’s axis carries its ring span in half-lengths, a ringless planet none', () => {
    const saturn = axisSeenFrom('saturn', 500_000 * SCALE_UNITS.KM_TO_MPC)!;
    const earth = axisSeenFrom('earth', 60_000 * SCALE_UNITS.KM_TO_MPC)!;

    // Half-length 2 × 58 232 = 116 464 km; the rings run from 74 500 to 140 220 km.
    expect(saturn.ringRadii[0]).toBeCloseTo(0.6397, 4);
    expect(saturn.ringRadii[1]).toBeCloseTo(1.204, 4);
    expect(earth.ringRadii).toEqual([0, 0]);
  });

  it('earth’s axis fades out as the planet fills the view', () => {
    const seenFromKm = (km: number) => axisSeenFrom('earth', km * SCALE_UNITS.KM_TO_MPC);

    expect(seenFromKm(60_000)!.opacity).toBe(1);
    const partway = seenFromKm(19_000)!.opacity;
    expect(partway).toBeGreaterThan(0);
    expect(partway).toBeLessThan(1);
    expect(seenFromKm(12_000)).toBeUndefined();
  });

  it('a body under the size gate has no axis', () => {
    expect(axisSeenFrom('phobos', 200 * SCALE_UNITS.KM_TO_MPC)).toBeDefined();
    expect(axisSeenFrom('phobos', SCALE_UNITS.AU_TO_MPC)).toBeUndefined();
  });
});
