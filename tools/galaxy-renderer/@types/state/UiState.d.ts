import type { LinkSource } from '../link/LinkSource';
import type { StructureUnder } from '../structure/StructureUnder';
import type { GalaxyDocument } from '../../../../src/layers/milkyWay/document/@types/GalaxyDocument';

/**
 * UiState — app chrome state that lives in the store because it's Intent,
 * not derived: which control-panel sections are expanded, the last
 * copy/paste-JSON feedback message, and the auto-rotate toggle (a camera
 * *behaviour* intent, not a camera pose — the pose itself stays outside the
 * store, driven per frame).
 */
export type UiState = {
  readonly openSections: Readonly<
    Record<
      | 'view'
      | 'developer'
      | 'starBudget'
      | 'arms'
      | 'armField'
      | 'armCloud'
      | 'armSpurs'
      | 'hii'
      | 'hiiShells'
      | 'hiiDig'
      | 'hiiYoungStars'
      | 'ismMap'
      | 'ismMapFluid'
      | 'debugViews'
      | 'pop'
      | 'dust'
      | 'analyticDust'
      | 'dustCloud'
      | 'glob'
      | 'render'
      | 'field'
      | 'fade'
      | 'perf'
      | 'multi',
      boolean
    >
  >; // all true, as in the spike
  readonly copyFeedback: string; // '' | 'copied ✓' | 'failed' | 'loaded ✓' | 'invalid'
  /** Why the last link or file did not open as asked; shown until dismissed or another opens. */
  readonly openProblem: string;
  readonly loaded: GalaxyDocument | null; // the document as opened: what resets go back to
  /** The galaxy a view link names; null when a URL cannot (a loaded local file). */
  readonly linkSource: LinkSource | null;
  readonly presetId: string; // the picked `GalaxyPresetEntry.id`, '' for none
  readonly structureUnder: StructureUnder;
  /** The structure editor: the arms, bar and bulge drawn over the galaxy, and moved. */
  readonly editingStructure: boolean;
  /** Tab: the lines and handles are out of the way, to compare against what lies under them. */
  readonly structureHidden: boolean;
  readonly autoRotate: boolean; // default true; engine toggle intent (not pose) so it lives in the store
};
