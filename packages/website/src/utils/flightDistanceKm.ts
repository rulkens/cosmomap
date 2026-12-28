import { FLIGHT_PATH } from '../data/flightPath';
import { hermiteBetween } from './hermiteBetween';

// The clip player's matched join (`resolveSeqJoins`): a monotone cubic in ln(km), each inner knot
// passed at the harmonic mean of its two legs' average speeds, both ends at rest.
const SPEEDS = FLIGHT_PATH.slice(1).map(([sec, km], i) => {
  const [fromSec, fromKm] = FLIGHT_PATH[i]!;
  return Math.log(km / fromKm) / (sec - fromSec);
});
const KNOT_SPEEDS = FLIGHT_PATH.map((_, i) => {
  const before = SPEEDS[i - 1];
  const after = SPEEDS[i];
  return before && after ? (2 * before * after) / (before + after) : 0;
});

/** How far the flight's camera is from Earth's centre, in km, `sec` seconds into the film. */
export function flightDistanceKm(sec: number): number {
  let i = 0;
  while (i < SPEEDS.length - 1 && sec > FLIGHT_PATH[i + 1]![0]) i++;
  const [fromSec, fromKm] = FLIGHT_PATH[i]!;
  const [toSec, toKm] = FLIGHT_PATH[i + 1]!;
  const width = toSec - fromSec;
  return Math.exp(
    hermiteBetween(
      Math.log(fromKm),
      Math.log(toKm),
      KNOT_SPEEDS[i]!,
      KNOT_SPEEDS[i + 1]!,
      width,
      Math.min(1, Math.max(0, (sec - fromSec) / width)),
    ),
  );
}
