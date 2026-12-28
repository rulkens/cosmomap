import type { PresetWarp } from './@types/PresetWarp';
import type { GalaxyMeasurement } from './@types/GalaxyMeasurement';
import { warpFromTipAngle } from '../galaxy-renderer/src/data/warpFromTipAngle';

/**
 * The warp each preset galaxy wears, keyed by preset name; angles and onsets assume the preset's
 * own disc radius. A galaxy seen near face-on shows nothing of its warp, so one without a
 * published stellar value takes the typical small one, never the Milky Way's.
 */
export const MEASURED_WARPS: Readonly<
  Record<
    'milky-way' | 'm51' | 'typical',
    PresetWarp & { readonly source: GalaxyMeasurement['source'] }
  >
> = {
  // Classical Cepheids, a 20 kpc disc: mean of Chen et al. 2019 (Nat. Astron. 3, 320: 0.060
  // (R - 7.72)^1.33 kpc, nodes 17.5°) and Skowron et al. 2019 (Acta Astron. 69, 305), 0.07 kpc
  // rms. The leading twist stands in for the nodes' offset from the Sun-centre line.
  'milky-way': {
    warpStrength: 0.25,
    warpStart: 0.23,
    warpTwist: -0.42,
    source: { kind: 'published', from: 'Cepheids: Chen et al. 2019 and Skowron et al. 2019' },
  },
  // Oikawa & Sofue 2014 (PASJ 66, 77): the disc bends by 12° from 7.5 kpc to 13 kpc. Gas
  // kinematics under an assumed rotation curve; no stellar value is published.
  m51: {
    warpStrength: warpFromTipAngle(12, 0.53),
    warpStart: 0.53,
    warpTwist: 0,
    source: { kind: 'published', from: 'Oikawa & Sofue 2014, gas kinematics' },
  },
  // The median edge-on spiral, 2.6° (Reshetnikov & Combes 1998).
  typical: {
    warpStrength: warpFromTipAngle(2.6, 0.7),
    warpStart: 0.7,
    warpTwist: -0.15,
    source: { kind: 'typical', from: 'median edge-on spiral, Reshetnikov & Combes 1998' },
  },
};
