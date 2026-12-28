/**
 * The site's copy of the flight's camera path against the clip the film was
 * recorded from, played by the app's own compiler and evaluator: a re-tuned leg
 * or another join rule must fail here, or the distance printed beside the flight
 * goes wrong without anything else noticing.
 */
import { describe, expect, it } from 'vitest';

import { FLIGHT_PATH } from '../../../packages/website/src/data/flightPath';
import { fact } from '../../../packages/website/src/data/fact';
import { flightDistanceKm } from '../../../packages/website/src/utils/flightDistanceKm';
import { heroFlight } from '../../../src/compositions/clips/heroFlight';
import { evaluateClip } from '../../../src/services/engine/camera/clips/evaluateClip';
import { SCALE_UNITS } from '../../../src/data/scaleUnits';

const clip = heroFlight(0).data;
const clipKm = (sec: number): number => evaluateClip(clip, sec).distance / SCALE_UNITS.KM_TO_MPC;
const [endSec, endKm] = FLIGHT_PATH.at(-1)!;

describe('flight camera path', () => {
  it('is the clip’s distance at every knot and between them, resting after the last', () => {
    for (let sec = 0; sec <= endSec + 1.5; sec += 0.125) {
      expect(flightDistanceKm(sec) / clipKm(sec), `${sec} s`).toBeCloseTo(1, 6);
    }
  });

  it('the fact row states the same numbers', () => {
    const text = fact('flight-camera-path').text;
    const [, startKm] = FLIGHT_PATH[0]!;
    expect(text).toContain(`${(Math.round(startKm / 10) * 10).toLocaleString('en-GB')} kilometres`);
    const farMpc = Math.round((endKm * SCALE_UNITS.KM_TO_MPC) / 100) * 100;
    expect(text).toContain(`${farMpc.toLocaleString('en-GB')} megaparsecs in ${endSec} seconds`);
  });
});
