import type { FlightShotPlan } from './@types/FlightShotPlan';

// Vertical field of view of the clip's own lens.
const CLIP_HALF_TAN = Math.tan((60 / 2) * (Math.PI / 180));

/**
 * The stills of the Home flight, one row per stop of `flightStops.ts`, shot at the
 * pose `heroFlight` has at that stop's second and at the film's clock (`simTime`, the instant the
 * take was recorded at). `focal` is the lens's focal length as a share of the picture's height:
 * the wide one is the film's, so a landscape still is the film's frame. `supersample` renders that
 * many times the delivered size; line and point widths are whole device pixels, so less of it draws
 * them relatively thicker.
 */
export const FLIGHT_SHOT_PLAN: FlightShotPlan = {
  simTime: '2026-12-28T12:00:00.000Z',
  size: {
    landscape: { width: 2560, height: 1440 },
    portrait: { width: 720, height: 1600 },
  },
  focal: {
    landscape: 0.5 / CLIP_HALF_TAN,
    portrait: 0.6 / Math.tan((100 / 2) * (Math.PI / 180)),
  },
  // Upright, 1440 px are rendered for the 720 delivered: a phone's first screen has to load fast.
  supersample: { landscape: 1.5, portrait: 2 },
  settleMs: 4000,
  stops: {
    // The page's first picture stays up until the reader scrolls, so its wide frame is delivered at
    // the size it is rendered at. Surface tiles stream in after the app reports settled.
    earth: {
      size: { landscape: { width: 3840, height: 2160 } },
      supersample: { landscape: 1 },
      settleMs: 12000,
      quality: { landscape: 32, portrait: 40 },
    },
    // At 1.5 the landscape's orbits are the film's hairlines again; upright renders at 1080 px.
    'outer-planets': { supersample: { landscape: 1, portrait: 1.5 }, quality: { portrait: 40 } },
    // The galaxy lies well left of the target: wider than the other stops, to keep its whole disc in.
    'milky-way': { focal: { portrait: 0.17 } },
    // The upright web has the clip's lens, for the wide frame's centred glow.
    'cosmic-web': {
      focal: { portrait: 0.6 / CLIP_HALF_TAN },
      settleMs: 12000,
      // Dense stars everywhere, which cost bytes at any quality.
      quality: { landscape: 40, portrait: 32 },
    },
    // Wide enough that the sphere is whole on a 9:20 phone: it spans 0.92 of the width.
    universe: { focal: { portrait: 0.4 } },
  },
};
