const AU_KM = 149_597_870.7;
const MPC_KM = 3.085677581491367e19;

/**
 * The camera's path in the hero flight, copied from the clip the film was
 * recorded from (`heroFlight` in the app): where each
 * leg of the pull-back ends, as [film second, km from Earth's centre]. After the
 * last knot the camera rests.
 * tests/packages/website/flightDistanceKm.test.ts holds these to the clip.
 */
export const FLIGHT_PATH: readonly (readonly [sec: number, km: number])[] = [
  [0, 19_139.547],
  [3, 60_000],
  [8, 9 * AU_KM],
  [13, 130 * AU_KM],
  [20, 0.007 * MPC_KM],
  [25, 0.07 * MPC_KM],
  [29.5, 70 * MPC_KM],
  [33.5, 330 * MPC_KM],
  [40, 31_000 * MPC_KM],
];
