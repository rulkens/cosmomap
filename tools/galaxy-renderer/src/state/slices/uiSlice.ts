/**
 * uiSlice — app chrome state: which control-panel sections are expanded, the
 * last copy/paste-JSON feedback message, and the auto-rotate toggle. See
 * `UiState`'s docblock for why `autoRotate` lives here rather than on the
 * camera: it's a behaviour *intent*, not a pose.
 */

import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { UiState } from '../../../@types/state/UiState';
import { DEFAULT_UI_STATE } from '../../data/defaultUiState';
import { documentOpened, lookModelSet } from './documentSlice';

const uiSlice = createSlice({
  name: 'ui',
  initialState: DEFAULT_UI_STATE,
  reducers: {
    sectionToggled: (ui, action: PayloadAction<keyof UiState['openSections']>) => {
      ui.openSections[action.payload] = !ui.openSections[action.payload];
    },
    copyFeedbackSet: (ui, action: PayloadAction<string>) => {
      ui.copyFeedback = action.payload;
    },
    presetSelected: (ui, action: PayloadAction<string>) => {
      ui.presetId = action.payload;
    },
    /** Why the last link or file was not opened as asked; '' when nothing to say. */
    openProblemSet: (ui, action: PayloadAction<string>) => {
      ui.openProblem = action.payload;
    },
    linkSourceSet: (ui, action: PayloadAction<UiState['linkSource']>) => {
      ui.linkSource = action.payload;
    },
    /** Editing needs a camera that stands still. */
    editingStructureSet: (ui, action: PayloadAction<boolean>) => {
      ui.editingStructure = action.payload;
      ui.structureHidden = false;
      ui.autoRotate &&= !action.payload;
    },
    structureHiddenToggled: (ui) => {
      ui.structureHidden = !ui.structureHidden;
    },
    structureUnderSet: (ui, action: PayloadAction<UiState['structureUnder']>) => {
      ui.structureUnder = action.payload;
    },
    autoRotateSet: (ui, action: PayloadAction<boolean>) => {
      ui.autoRotate = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(documentOpened, (ui, { payload }) => {
      // immer's draft types reject the readonly arrays inside a galaxy.
      ui.loaded = payload as unknown as typeof ui.loaded;
      ui.openProblem = '';
      // Structure is edited in Map alone: another model leaves the mode.
      ui.editingStructure &&= payload.look.model === 'map';
    });
    builder.addCase(lookModelSet, (ui, { payload }) => {
      ui.editingStructure &&= payload === 'map';
    });
  },
});

export const {
  sectionToggled,
  copyFeedbackSet,
  presetSelected,
  openProblemSet,
  linkSourceSet,
  editingStructureSet,
  structureHiddenToggled,
  structureUnderSet,
  autoRotateSet,
} = uiSlice.actions;
export default uiSlice.reducer;
