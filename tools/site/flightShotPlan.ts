import type { FlightShotPlan } from './@types/FlightShotPlan';

// Vertical field of view of the clip's own lens, and of the upright lens the owner approved on a
// canvas reaching 1.2 pictures high.
const CLIP_HALF_TAN = Math.tan((60 / 2) * (Math.PI / 180));
const UPRIGHT_HALF_TAN = Math.tan((100 / 2) * (Math.PI / 180));

/**
 * The stills and cut-outs of the Home flight, one row per stop of `flightStops.ts`, shot at the
 * pose `heroFlight` has at that stop's second and at the film's clock (`simTime`, the instant the
 * take was recorded at). `focal` is the lens's focal length as a share of the picture's height:
 * the wide one is the film's, so a landscape still is the film's frame. `supersample` renders that
 * many times the delivered size; line and point widths are whole device pixels, so less of it draws
 * them relatively thicker. A cut-out's `density` is its pixels per still pixel.
 */
export const FLIGHT_SHOT_PLAN: FlightShotPlan = {
  simTime: '2026-12-28T12:00:00.000Z',
  width: { landscape: 2560, portrait: 1080 },
  aspect: { landscape: 16 / 9, portrait: 9 / 20 },
  focal: { landscape: 0.5 / CLIP_HALF_TAN, portrait: 0.6 / UPRIGHT_HALF_TAN },
  supersample: { landscape: 1.5, portrait: 4 / 3 },
  quality: 50,
  cutoutQuality: 50,
  edgeFade: 0.08,
  settleMs: 4000,
  stops: {
    earth: {
      // Surface tiles stream in after the app reports settled.
      settleMs: 12000,
      cutout: { matte: 'occluding' },
    },
    'outer-planets': {
      // At 1.5 the orbits are the film's hairlines again.
      supersample: { landscape: 1, portrait: 1 },
      // Half density: at twice the still's size it is tens of MB once decoded on a phone.
      cutout: { matte: 'emissive', keepPasses: ['orbit-trails'], density: 0.5 },
    },
    'milky-way': {
      // The galaxy lies well left of the target: wider than the other stops, to keep its whole disc in.
      focal: { portrait: 0.17 },
      cutout: {
        matte: 'emissive',
        keepPasses: ['milky-way-aggregate', 'milky-way-upsample', 'milky-way'],
        // A soft glow: half the pixels and a lower quality cost it nothing that shows.
        density: 0.5,
        quality: 38,
      },
    },
    // The upright web has the clip's lens, for the wide frame's centred glow.
    'cosmic-web': {
      focal: { portrait: 0.6 / CLIP_HALF_TAN },
      settleMs: 12000,
      // Dense stars everywhere: the upright one has to stay near 250 KB.
      quality: { landscape: 40, portrait: 35 },
    },
    // Wide enough that the sphere is whole on a 9:20 phone: it spans 0.92 of the width.
    universe: { focal: { portrait: 0.4 } },
  },
};
