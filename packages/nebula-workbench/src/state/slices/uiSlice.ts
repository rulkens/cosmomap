import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { NebulaView } from '../../../@types/engine/NebulaView';
import type { UiSectionId } from '../../../@types/state/UiSectionId';
import type { UiState } from '../../../@types/state/UiState';

const INITIAL: UiState = {
  view: 'sun',
  viewNonce: 0,
  autoRotate: false,
  openSections: { look: true, view: true },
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
    sectionToggled(state, { payload }: PayloadAction<UiSectionId>) {
      return {
        ...state,
        openSections: { ...state.openSections, [payload]: !state.openSections[payload] },
      };
    },
  },
});

export const { viewRequested, autoRotateSet, sectionToggled } = uiSlice.actions;
export default uiSlice.reducer;
