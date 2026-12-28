import type { Clip } from '../../@types/animation/Clip';
import type { Effect } from '../../@types/animation/Effect';
import {
  dollyTo,
  spin,
  all,
  seq,
  hold,
  wait,
  hide,
} from '../../services/engine/animation/effectHelpers';
import { earthDaysideStart } from './makers/earthDaysideStart';
import { SCALE_UNITS } from '../../data/scaleUnits';

const KM = SCALE_UNITS.KM_TO_MPC;
const AU = SCALE_UNITS.AU_TO_MPC;

// Legs of few decades hold the stops (Earth, orbits, Milky Way, web), each at its leg's middle;
// legs of many decades cross the dull stretches.
const LEGS = [
  { toMpc: 60_000 * KM, sec: 3 },
  { toMpc: 9 * AU, sec: 5 },
  { toMpc: 130 * AU, sec: 5 },
  { toMpc: 0.007, sec: 7 },
  { toMpc: 0.07, sec: 5 },
  { toMpc: 70, sec: 4.5 },
  { toMpc: 330, sec: 4 },
  { toMpc: 31_000, sec: 6.5 },
];
// The recorder's frame after a clip's end shows every label again; this rest keeps the
// film's cut point clear of it.
const REST_SEC = 1.5;
const DEG = Math.PI / 180;
// Each table ends its moves on stops. Yaw all but rests from the Milky Way (22.5 s) to the web
// (31.5 s) while pitch tips under the ecliptic: that view has the SDSS density volume's glow
// centred and its straight faces out of frame. It holds only at the take's pinned instant, as
// yaw counts from Earth's sunward direction.
const YAW = [
  { byDeg: 19.3, sec: 10.5 },
  { byDeg: 52.4, sec: 12 },
  { byDeg: 2, sec: 9 },
  { byDeg: 46.3, sec: 8.5 },
];
const PITCH_FROM_SEC = 22.5;
const PITCH = [
  { byDeg: -50, sec: 9 },
  { byDeg: -5, sec: 8.5 },
];

function turn(ch: 'yaw' | 'pitch', moves: readonly { byDeg: number; sec: number }[]): Effect {
  return seq(
    moves.map((move) => spin(ch, { by: move.byDeg * DEG, over: move.sec })),
    { overlap: 0 },
  );
}

/**
 * heroFlight — the website's Home film and its stills: one pull-back from sunlit
 * Earth to the whole observable universe, slow around the page's five stops and
 * quick between them. The legs are joined (`seq` overlap 0), so the speed is
 * continuous and the camera rests only at the two ends.
 */
export function heroFlight(simDays: number): Clip {
  return {
    id: 'heroFlight',
    label: 'Website hero flight',
    data: {
      start: earthDaysideStart(simDays),
      timeline: [
        hide(['labels', 'cosmicStructure', 'milkyWayStructure', 'zoneOfAvoidance'], 0),
        all([
          seq(
            LEGS.map((leg) => dollyTo(leg.toMpc, leg.sec)),
            { overlap: 0 },
          ),
          turn('yaw', YAW),
          seq([wait(PITCH_FROM_SEC), turn('pitch', PITCH)]),
        ]),
        hold(REST_SEC),
      ],
    },
  };
}
