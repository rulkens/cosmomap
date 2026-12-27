import type { BenchPose } from '../@types/bench/BenchPose';
import { orbitEye } from '../src/engine/camera/orbitEye';
import { FIELD_PERF_POSES } from '../perf/fieldPerfPoses';
import {
  MILKY_WAY_DISC_RADIUS_KPC,
  SUN_GALACTOCENTRIC_RADIUS_KPC,
} from '../../../src/data/milkyWay/galacticCenter';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../src/data/milkyWay/milkyWayGalaxyParams';
import { outerRadiusOf } from '../../../src/services/engine/galaxyGenerator/shared/outerRadiusOf';

const AZ = 0.5;
const DEG = Math.PI / 180;
/** Straight down is degenerate for the camera basis. */
const FACE_ON_EL = 89.4 * DEG;
const OUTSIDE_DIST = 33;
/** ~50 pc above the midplane, in model units. */
const EYE_HEIGHT = 0.03;
const INSIDE_REACH = 4;

const sunRadius =
  (SUN_GALACTOCENTRIC_RADIUS_KPC / MILKY_WAY_DISC_RADIUS_KPC) *
  outerRadiusOf(MILKY_WAY_GALAXY_PARAMS);

const outside: BenchPose[] = (
  [
    ['face', FACE_ON_EL],
    ['60', 60 * DEG],
    ['20', 20 * DEG],
    ['10', 10 * DEG],
    ['5', 5 * DEG],
    ['2', 2 * DEG],
    ['0', 0],
  ] as const
).map(([name, el]) => ({
  name: `out-${name}`,
  pose: { az: AZ, el, dist: OUTSIDE_DIST, target: [0, 0, 0] },
}));

const inside: BenchPose[] = [20, 10, 5, 2, 0].map((deg) => {
  const offset = orbitEye(AZ, deg * DEG, INSIDE_REACH, [0, 0, 0]);
  return {
    name: `in-${deg}`,
    pose: {
      az: AZ,
      el: deg * DEG,
      dist: INSIDE_REACH,
      target: [
        sunRadius * Math.cos(AZ) - offset[0],
        EYE_HEIGHT - offset[1],
        sunRadius * Math.sin(AZ) - offset[2],
      ],
    },
  };
});

const perf: BenchPose[] = FIELD_PERF_POSES.map(({ name, pose }) => ({
  name: `perf-${name}`,
  pose: { target: [0, 0, 0], ...pose },
}));

/**
 * The bench's named poses. "Inside" puts the eye in the disc at the Sun's radius, just above the
 * midplane, pitched down by the angle toward the centre.
 */
export const BENCH_POSE_GROUPS: Readonly<Record<string, readonly BenchPose[]>> = {
  outside,
  inside,
  core: perf.filter(({ name }) => name === 'perf-core'),
  // The owner's view: low over the disc, close to the centre.
  low: [{ name: 'low-core', pose: { az: AZ, el: 7 * DEG, dist: 3.5, target: [0, 0, 0] } }],
  perf,
};
