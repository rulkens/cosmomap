import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { NebulaView } from '../../../@types/engine/NebulaView';
import type { UiSectionId } from '../../../@types/state/UiSectionId';
import type { UiState } from '../../../@types/state/UiState';

const INITIAL: UiState = {
  view: 'sun',
  viewNonce: 0,
  autoRotate: false,
  compare: false,
  wipe: 0.5,
  openSections: {
    look: true,
    view: true,
    compare: true,
    recipe: true,
    dust: false,
    light: false,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState: INITIAL as UiState,
  reducers: {
    viewRequested(state, { payload }: PayloadAction<NebulaView>) {
      return { ...state, view: payload, viewNonce: state.viewNonce + 1 };
    },
    autoRotateSet(state, { payload }: PayloadAction<boolean>) {
      return { ...state, autoRotate: payload };
    },
    compareSet(state, { payload }: PayloadAction<boolean>) {
      if (!payload) return { ...state, compare: false };
      // The image only lines up with a still camera at the Sun.
      return {
        ...state,
        compare: true,
        view: 'sun',
        viewNonce: state.viewNonce + 1,
        autoRotate: false,
      };
    },
    wipeMoved(state, { payload }: PayloadAction<number>) {
      return { ...state, wipe: payload };
    },
    sectionToggled(state, { payload }: PayloadAction<UiSectionId>) {
      return {
        ...state,
        openSections: { ...state.openSections, [payload]: !state.openSections[payload] },
      };
    },
  },
});

export const { viewRequested, autoRotateSet, compareSet, wipeMoved, sectionToggled } =
  uiSlice.actions;
export default uiSlice.reducer;
