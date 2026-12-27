/**
 * What an invented spiral's arms are drawn from. Unless a line says otherwise: medians and spreads
 * over ten hand-corrected traces (`data/seeds/galaxy_structures/full-*.json`, ic5332 m51 m109
 * ngc0628 1365 3351 4254 4321 4535 5248; held-out galaxies give nothing). Lengths are in R, the
 * disc's radius; angles in degrees.
 */
export const INVENTED_ARMS = {
  /**
   * Arm class shares (the rest flocculent) by stage and bar: counted over Buta et al. 2015's S4G
   * classes (VizieR J/ApJS/217/32, table1, SA and SB; 27 to 172 galaxies a cell), seen at 3.6 um.
   */
  classes: {
    Sa: { unbarred: { grand: 0.46, multi: 0.48 }, barred: { grand: 0.61, multi: 0.36 } },
    Sb: { unbarred: { grand: 0.19, multi: 0.69 }, barred: { grand: 0.39, multi: 0.58 } },
    Sc: { unbarred: { grand: 0.06, multi: 0.61 }, barred: { grand: 0.37, multi: 0.33 } },
    Sd: { unbarred: { grand: 0.08, multi: 0.07 }, barred: { grand: 0.09, multi: 0.22 } },
  },
  /** Main arms of a multi-armed galaxy (traces: 3, from 1 to 4). Weights by eye. */
  multiCounts: [3, 3, 3, 4, 4, 2],
  /** Median pitch by stage (traces Sb 14, Sc 19-22, Scd 17; all 17; Sa, Sd by eye). */
  pitch: { Sa: 11, Sb: 15, Sc: 19, Sd: 22 },
  /** The most a main arm opens (90th percentile of the traces): more, and it wraps too little. */
  mostPitch: 24,
  /** ln spread of a galaxy's pitch about its stage's, and of an arm's about its galaxy's. By eye. */
  pitchSpread: { galaxy: 0.22, arm: 0.1 },
  /** An arm's pitch wanders: spread (traced), and the angle it forgets itself over (by eye). */
  wobble: { degrees: 7, memory: 1.05 },
  /** A drawn curve's nodes, radians apart. */
  step: 0.35,
  /**
   * How far an invented curve's few points may leave the drawn one: place and width in the local
   * width, contrast in the curve's strongest. By eye: the finished picture does not show it.
   */
  sparse: { place: 0.25, width: 0.25, contrast: 0.25 },
  /** Where an unbarred galaxy's main arms start (.07 to .36). */
  start: { least: 0.07, most: 0.28 },
  /** Where a barred one's start, over the bar's half length (1.14). */
  barStart: { least: 0.95, most: 1.2 },
  /** Where main arms end (.61 to .91). */
  end: { least: 0.62, most: 0.92 },
  /** A main arm is at least this long, as the traces tell one from a branch. */
  leastMainLength: 1,
  /** The most a main arm winds (90th percentile of the traced turns). */
  mostTurn: (450 * Math.PI) / 180,
  /**
   * FWHM across a curve by radius; its ln spread between curves by eye. Traced, but the last held
   * at .07 (traced .105): finished arms then end as narrow as real ones' young light does.
   */
  widthRadii: [0.12, 0.37, 0.62, 0.87],
  widths: [0.03, 0.06, 0.07, 0.07],
  widthSpread: 0.25,
  /**
   * How a main arm's width swells and pinches along it, over the radius's usual one: ln spread
   * `sd`, held within `most` of them; `follows` weighs the two values `every` radians back. Set so
   * finished arms measure as the traced ones do, each about its own mean: ln spread .29, widest
   * over narrowest 2.8, correlation .60 at .35 rad and .25 at .7. An arm's own mean takes up
   * part of both, so the series itself has more. Spurs hardly vary (1.2) and are left alone.
   */
  swell: { sd: 0.42, every: 0.35, follows: [1, -0.25], most: 2 },
  /** A curve narrows over its last `over` of length to `to` of the width (traced mains end .07). */
  taper: { over: 0.3, to: 0.75 },
  /** Main arms' width over that: a grand design's are bolder (traced 1.6 times the others'). */
  mainWidth: { grand: 1.35, multi: 1, flocculent: 1 },
  /** How far from opposite two arms stand (traces: 170 apart, not 180); the spread by eye. */
  phaseJitter: (12 * Math.PI) / 180,
  /**
   * A main arm's contrast over the galaxy's strongest, for the second and for any after (traces:
   * the weakest is .41 of the strongest); the ranges by eye.
   */
  weaker: { pair: [0.6, 0.95], second: [0.35, 0.95], later: [0.25, 0.7] },
  /**
   * A grand design's strongest arm over the painter's usual one, drawn per galaxy, set so that the
   * rendered disc at .45 to .65 R has four real grand designs' contrast (90th over 10th percentile
   * round a ring, 0.8 kpc blur: 2.4 mag both). The old light map's is then 1.6 mag to their 2.1
   * (1.7 to 2.2); at 1 it had 1.2.
   */
  grandContrast: { least: 1.6, most: 2.4 },
  /**
   * The radii over which that boldness goes back to the usual arm's: arm light outlasts the disc's
   * end, so a bold arm there would add light to the outer rings.
   */
  boldTo: { from: 0.55, to: 0.75 },
  /**
   * The other curves' contrast as a multiple of the usual arm, by eye. Traced branches are a
   * quarter of a main arm's; drawn that faint they vanish under the painter's blur.
   */
  contrast: { multi: 0.95, flocculent: 0.6, branch: 0.5, segment: 0.45, feather: 0.35 },
  /**
   * Per R of main arm: branches and loose segments. Grand designs carry about half as many as the
   * others (traced .9 and 1.7 together per R), and fainter beside their arms (by eye).
   */
  branches: { grand: 0.35, multi: 0.7 },
  segments: { grand: 0.15, multi: 0.6 },
  secondaryContrast: { grand: 0.7, multi: 1 },
  /** A branch, segment or flocculent piece: length (.19 to .79). */
  length: { least: 0.18, most: 0.75 },
  /** Degrees a branch opens from its arm, outwards (traces: -27 to +44; range by eye). */
  opening: { least: 8, most: 28 },
  /** Short ticks off an arm (traced per R: grand designs .1, others 4; 70 from its course). */
  feathers: {
    mostPerR: { grand: 0.15, multi: 1.2 },
    length: [0.03, 0.08],
    angle: [45, 70],
    width: 0.016,
  },
  /** A flocculent galaxy: its few longer pieces (kind `arm`), then short ones. All by eye. */
  flocculent: { arms: [2, 5], pieces: [10, 22], armLength: [0.5, 1.3] },
  /** Where loose pieces start (traces .07 to .47). */
  pieceStart: { least: 0.07, most: 0.47 },
  /** A loose piece's pitch over its galaxy's, and its ln spread (traced 21, 9 to 43). */
  piecePitch: { over: 1.2, spread: 0.55 },
  /** By eye: past it the editor's draft drags. */
  mostCurves: 30,
} as const;
