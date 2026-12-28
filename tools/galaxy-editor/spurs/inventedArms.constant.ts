/**
 * What a generated spur is drawn from. Unless a line says otherwise: medians and spreads over ten
 * hand-corrected traces (`data/seeds/galaxy_structures/full-*.json`, ic5332 m51 m109 ngc0628 1365
 * 3351 4254 4321 4535 5248; held-out galaxies give nothing). Lengths are in R, the disc's radius;
 * angles in degrees.
 */
export const INVENTED_ARMS = {
  /** Median pitch by stage (traces Sb 14, Sc 19-22, Scd 17; all 17; Sa, Sd by eye). */
  pitch: { Sa: 11, Sb: 15, Sc: 19, Sd: 22 },
  /** An arm's pitch wanders: spread (traced), and the angle it forgets itself over (by eye). */
  wobble: { degrees: 7, memory: 1.05 },
  /** A drawn curve's nodes, radians apart. */
  step: 0.35,
  /**
   * How far an invented curve's few points may leave the drawn one: place and width in the local
   * width, contrast in the curve's strongest. By eye: the finished picture does not show it.
   */
  sparse: { place: 0.25, width: 0.25, contrast: 0.25 },
  /** Where main arms end (.61 to .91). */
  end: { least: 0.62, most: 0.92 },
  /** The most a main arm winds (90th percentile of the traced turns). */
  mostTurn: (450 * Math.PI) / 180,
  /**
   * FWHM across a curve by radius; its ln spread between curves by eye. Traced, but the last held
   * at .07 (traced .105): finished arms then end as narrow as real ones' young light does.
   */
  widthRadii: [0.12, 0.37, 0.62, 0.87],
  widths: [0.03, 0.06, 0.07, 0.07],
  /** A curve narrows over its last `over` of length to `to` of the width (traced mains end .07). */
  taper: { over: 0.3, to: 0.75 },
  /**
   * The radii over which a strength above the usual arm's goes back to it: arm light outlasts the
   * disc's end, so a bold arm there would add light to the outer rings.
   */
  boldTo: { from: 0.55, to: 0.75 },
  /**
   * The other curves' contrast as a multiple of the usual arm, by eye. Traced branches are a
   * quarter of a main arm's; drawn that faint they vanish when the picture is blurred.
   */
  contrast: { multi: 0.95, flocculent: 0.6, branch: 0.5, segment: 0.45, feather: 0.35 },
  /** Grand designs' branches are fainter beside their arms than the others' (by eye). */
  secondaryContrast: { grand: 0.7, multi: 1 },
  /** A branch, segment or flocculent piece: length (.19 to .79). */
  length: { least: 0.18, most: 0.75 },
  /** Degrees a branch opens from its arm, outwards (traces: -27 to +44; range by eye). */
  opening: { least: 8, most: 28 },
} as const;
