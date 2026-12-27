/** The painter's numbers; the description they act on is in `tools/galaxy-dust/netpaint/CONTRACT.md`. */
export const DRAWN_ARMS_RMIN = 0.02;
/** Radii the ring profiles and ring means are taken at. */
export const DRAWN_ARMS_RINGS = 64;
/** Arc between a curve's knots, in (ln radius, angle). */
export const DRAWN_ARMS_KNOT_STEP = 0.16;
/** Points drawn along each stretch between two knots. */
export const DRAWN_ARMS_SUB = 3;
/** Only inside this radius is painted. */
export const DRAWN_ARMS_DISC = 0.995;

export const DRAWN_ARMS_TEMPLATES_URL = '/lut/drawnArms/templates.json';
/** Where a galaxy with no photo has its smooth disc end, in the radius (CONTRACT.md has `end`). */
export const DRAWN_ARMS_DISC_END = 0.78;
/** The farthest a painted disc's end reaches, in the radius. */
export const DRAWN_ARMS_MOST_REACH = 0.93;

/**
 * Scale lengths of a galaxy with no photo, in its radius: median exponential fits of the old and
 * young light over 60 spirals with measured maps (old: 0.19 to 0.29 by type, too close to split).
 */
export const DRAWN_ARMS_OLD_SCALE = 0.23;
export const DRAWN_ARMS_YOUNG_SCALE = 0.3;
/** How much of a template profile's departure from its own local mean stays on the exponential. */
export const DRAWN_ARMS_RIPPLE = 0.5;

/**
 * Arm light over the interarm, young and old, at the radii given: fitted by painting seven measured
 * documents' arms and twelve invented galaxies of 5 to 20 kpc and matching the arms' light over
 * their ring's median, both at 0.2 kpc blur. The measure barely sees the inner radius, which is
 * held at the middle one's. Narrow arms stand lower in the documents too, so nothing makes up for
 * a blur. The outer young one is set on finished maps instead, the patches sharpening it: fitted
 * on painted pictures (13), arms ended in bright patches. And the light arm's width over the
 * traced curve's.
 */
export const DRAWN_ARMS_ARM_RADII = [0.25, 0.45, 0.65] as const;
export const DRAWN_ARMS_ARM_YOUNG = [3.7, 3.7, 4.5] as const;
export const DRAWN_ARMS_ARM_OLD = [2.5, 2.5, 4.85] as const;
export const DRAWN_ARMS_YOUNG_WIDTH = 1.07;
export const DRAWN_ARMS_OLD_WIDTH = 1.42;
/** The contrast of an arm of the median donor; a curve's own, over this, scales its ratios. */
export const DRAWN_ARMS_USUAL_CONTRAST = 1.48;
/**
 * The same for a real galaxy, whose arms' strengths are read off its light (`armStrengthsOf`): the
 * median arm of the seven galaxies the patches come from.
 */
export const DRAWN_ARMS_MEASURED_CONTRAST = 0.41;
/**
 * How an arm's light varies along it, over 26 traced arms of seven measured documents: the spread
 * of its ln, the arc in (ln r, angle) over which it forgets itself (1/e), and how much of it young,
 * old and dust share (correlations of .79 and .78).
 */
export const DRAWN_ARMS_ALONG_SPREAD = 1.0;
export const DRAWN_ARMS_ALONG_LENGTH = 0.23;
export const DRAWN_ARMS_ALONG_SHARED = 0.8;
/** Painted g-r of a drawn arm's crest over the rest; the documents' arms differ by .02 to .08. */
export const DRAWN_ARMS_ARM_COLOUR = -0.08;
// g-r off the arms of a drawn galaxy by r / R: nine measured documents' means. Only its shape shows,
// a map's colour being read about the galaxy's own.
export const DRAWN_ARMS_GR_RADII = [0.07, 0.22, 0.37, 0.52, 0.67, 0.82];
export const DRAWN_ARMS_GR = [0.65, 0.56, 0.52, 0.5, 0.49, 0.5];

/**
 * Inside a drawn galaxy's bar, medians of four barred galaxies: g-r over that of the disc outside,
 * and the young light left of the disc's. Two of them have a nuclear ring at this share of the
 * bar's half length.
 */
export const DRAWN_ARMS_BAR_WARMTH = 0.14;
export const DRAWN_ARMS_BAR_YOUNG = 0.05;
export const DRAWN_ARMS_NUCLEAR_RING = 0.1;
/** Young light of that ring over the disc's just outside the bar. */
export const DRAWN_ARMS_RING_YOUNG = 5;

// A bar's dust lanes and old light, measured on six barred galaxies of the dust targets (ngc1097,
// 1365, 1512, 1672, 3351, 4548). Lengths are shares of the bar's half length: a lane runs that far
// to the leading side, so wide (FWHM), adding so many times the ring's mean dust.
export const DRAWN_ARMS_LANE_OFFSET = 0.15;
export const DRAWN_ARMS_LANE_WIDTH = 0.14;
export const DRAWN_ARMS_LANE_DUST = 2;
/** The share of young light and dust a bar takes from its oval. */
export const DRAWN_ARMS_BAR_HOLLOW = 1 / (1 + Math.exp(0.5));
/** Old light added along the bar over the disc's, and its FWHM across. */
export const DRAWN_ARMS_BAR_OLD = 1;
export const DRAWN_ARMS_BAR_OLD_WIDTH = 0.46;

/**
 * An arm comes in kpc stretches. In one, the chance of at most 0, 1, 2 ... HII regions: those of
 * seven galaxies along their traced arms. Most are empty and a few crowded.
 */
export const DRAWN_ARMS_STRETCH_KPC = 1;
/** A stretch in radii, at least: a galaxy of 1000 kpc, the widest a document may state. */
export const DRAWN_ARMS_LEAST_STEP = DRAWN_ARMS_STRETCH_KPC / 1000;
export const DRAWN_ARMS_COUNT_CDF = [
  0.702, 0.799, 0.866, 0.906, 0.943, 0.966, 0.983, 0.989, 0.992, 0.995, 0.997, 1,
];
/**
 * A stretch's young light over the arm's about it, in the same seven: the median with no region,
 * with one or two, with more, and the ln spread of each.
 */
export const DRAWN_ARMS_STRETCH_YOUNG = [0.89, 0.98, 1.13] as const;
export const DRAWN_ARMS_STRETCH_SPREAD = 0.34;
/** Sigma of the patch of young light a stretch's factor covers. */
export const DRAWN_ARMS_STRETCH_SIGMA_KPC = 0.4;
