/** Limits that keep an invented galaxy looking like its type; an edit afterwards may pass them. */
export const INVENTED_SHAPE_LIMITS = {
  /**
   * Index into a radius distribution's quantiles: the 2.5th percentile (S4G). Below it sit the
   * dwarf late types, too small for their painted arms to hold any detail.
   */
  leastRadiusQuantile: 2,
  /**
   * Least half-length of a barred galaxy's bar, share of the radius: strong bars in S0–Sb reach
   * about 0.38 R25 and in Sc–Sd 0.14 R25 (Erwin 2005, MNRAS 364, 283), R being about 1.3 R25.
   * The S4G draw includes weak bars, which do not show.
   */
  leastBarLength: { early: 0.22, late: 0.15 },
  /**
   * A bar as the documents measured from barred galaxies hold it: flat to two thirds of its half
   * length, its width and height per half length, and the most of the light it has there.
   */
  bar: {
    width: 0.18,
    height: 0.24,
    mostShare: 0.087,
    blobs: [
      { offset: 0, along: 0.24, across: 1, polar: 0.385, share: 0.27 },
      { offset: -0.34, along: 0.2, across: 1, polar: 1, share: 0.216 },
      { offset: 0.34, along: 0.2, across: 1, polar: 1, share: 0.216 },
      { offset: -0.66, along: 0.19, across: 1, polar: 0.423, share: 0.149 },
      { offset: 0.66, along: 0.19, across: 1, polar: 0.423, share: 0.149 },
    ],
  },
  /**
   * A lenticular disc's effective radius as a share of the radius: an S4G scale length's 1.68.
   * S4G's lengths and our radius (1.18 times the 3.6 um R25.5) are on one scale. Held short, so
   * the disc is dark before the light map closes off.
   */
  lenticularEffective: { least: 0.12, most: 0.32 },
  /**
   * A lenticular's bulge: its least light share (the 30th percentile of S4G's S0 decompositions,
   * whose zeros mean none fitted) and most (twice the NIRS0S mean of 0.3; S4G's ones mean no disc
   * fitted), its half-light radius per disc scale length and its Sersic index (NIRS0S,
   * Laurikainen+2010, MNRAS 405, 1089).
   */
  lenticularBulge: { leastShare: 0.18, mostShare: 0.6, radiusPerScale: 0.2, sersic: 2 },
  /**
   * How far past its traced end an arm carries on while fading, over its length: in seven measured
   * documents the arm's light over its ring is still there at the end and gone by about 1.15.
   */
  armFadePastEnd: 0.15,
} as const;
