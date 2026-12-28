import { FLIGHT_CUTOUTS } from '../../../../data/flightCutouts.ts';
import { FLIGHT_STOPS } from '../../../../data/flightStops.ts';

// How many stages wide a feathered still's box is, centred on the target (Stops.module.css). Its rim, solid
// to 52% of the radius, then clears the stage's farthest corner: √(1 + 1.5²) / 3.5 = 51.5% upright.
export const FEATHER_BOX = 3.5;
// Which stops leave as a cut-out (flightStillFrames).
export const STOP_CUTOUTS = FLIGHT_STOPS.map((stop) => stop.id in FLIGHT_CUTOUTS.scale);
// How much larger a stop's words start than they end, kept small so they stay sharp.
export const WORDS_PULL_BACK = 0.1;
// As shares of a leg: a stop's caption starts to leave here, and the next one's starts to
// arrive once it has gone, so two captions never share the corner they are both set in.
// The change is short, so wherever the page stops a caption is nearly always at full strength.
export const CAPTION_LEAVES = 0.44;
export const CAPTION_ARRIVES = 0.5;
export const CAPTION_FADE = 0.06;
// Pixels of scroll before the pinned stage lets go, over which the top bar's ground comes back:
// the closing words and the spine then scroll up under a bar that has its ground.
export const GROUND_RETURN_PX = 160;
// Per second: the picture settles on a new scroll position in about a quarter of a second.
export const FOLLOW_RATE = 14;
// The path is measured from Earth's centre; the readout says "from Earth", so it counts from the surface.
export const EARTH_RADIUS_KM = 6371;
