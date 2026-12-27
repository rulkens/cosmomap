/**
 * DEFAULT_UI_STATE — the boot app-chrome state: which control-panel sections
 * start expanded, no copy/paste feedback message yet, auto-rotate off.
 */

import type { UiState } from '../../@types/state/UiState';

export const DEFAULT_UI_STATE: UiState = {
  // VIEW alone starts open: the rest are tuning, and folded they read as a list to pick from.
  // FADE is open inside the folded DEVELOPER, its readout being the only place its two factors show.
  openSections: {
    view: true,
    developer: false,
    fade: true,
    starBudget: false,
    arms: false,
    armField: false,
    armCloud: false,
    armSpurs: false,
    hii: false,
    hiiShells: false,
    hiiDig: false,
    hiiYoungStars: false,
    ismMap: false,
    ismMapFluid: false,
    debugViews: false,
    pop: false,
    dust: false,
    analyticDust: false,
    dustCloud: false,
    glob: false,
    render: false,
    field: false,
    perf: false,
    multi: false,
  },
  copyFeedback: '',
  openProblem: '',
  loaded: null,
  presetId: '',
  linkSource: { preset: null, json: null },
  editingStructure: false,
  structureHidden: false,
  structureUnder: 'galaxy',
  // Off by default: this tool is the environment for tuning the app's Milky
  // Way star cloud, and A/B comparing two variants means comparing two
  // screenshots of the SAME static frame — a drifting camera makes them
  // incomparable. It also matters for the ms/frame readout: a rotating
  // camera changes how much of the galaxy fills the screen frame to frame,
  // so a spin keeps the frame-time number moving for reasons unrelated to
  // whatever change is being measured.
  autoRotate: false,
};
