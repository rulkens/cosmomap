import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { NebulaListing } from '../../../@types/plugin/NebulaListing';
import type { NebulaVolumeChoice } from '../../../@types/engine/NebulaVolumeChoice';
import type { NebulaState } from '../../../@types/state/NebulaState';

const INITIAL: NebulaState = {
  listing: [],
  id: null,
  choice: 'shipped',
  onScreen: null,
  error: null,
};

const nebulaSlice = createSlice({
  name: 'nebula',
  initialState: INITIAL as NebulaState,
  reducers: {
    nebulaListed(state, { payload }: PayloadAction<NebulaListing[]>) {
      return { ...state, listing: payload, id: state.id ?? payload[0]?.id ?? null };
    },
    volumeChosen(state, { payload }: PayloadAction<NebulaVolumeChoice>) {
      return { ...state, choice: payload, error: null };
    },
    volumeShown(state, { payload }: PayloadAction<string>) {
      return { ...state, onScreen: payload, error: null };
    },
    nebulaFailed(state, { payload }: PayloadAction<string>) {
      return { ...state, error: payload };
    },
  },
});

export const { nebulaListed, volumeChosen, volumeShown, nebulaFailed } = nebulaSlice.actions;
export default nebulaSlice.reducer;
