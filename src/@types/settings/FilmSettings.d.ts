/**
 * FilmSettings — the `settings.film` cluster: the look's switch, the letterbox
 * bars and their ratio, and two all-numeric knob records so each DebugPanel
 * board is one list.
 */

import type { FilmGlow } from './FilmGlow';
import type { FilmGrade } from './FilmGrade';

export type FilmSettings = {
  enabled: boolean;
  letterbox: boolean;
  /** Width over height of the picture the bars leave. */
  letterboxAspect: number;
  /** Galaxy colour while the look is on; off, galaxies draw at 1 (`filmColourStrength`). */
  colourStrength: number;
  grade: FilmGrade;
  glow: FilmGlow;
};
