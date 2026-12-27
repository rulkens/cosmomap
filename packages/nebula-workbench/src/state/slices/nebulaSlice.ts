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
  draftStamp: 0,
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
    draftLost(state, { payload }: PayloadAction<string>) {
      const entry = state.listing.find((nebula) => nebula.id === payload);
      if (entry) entry.hasDraft = false;
    },
    /** A new draft on disk: shown at once, reloaded if a draft already is. */
    draftBaked(state, { payload }: PayloadAction<string>) {
      const entry = state.listing.find((nebula) => nebula.id === payload);
      if (entry) entry.hasDraft = true;
      state.choice = 'draft';
      state.draftStamp++;
      state.error = null;
    },
    nebulaFailed(state, { payload }: PayloadAction<string>) {
      return { ...state, error: payload };
    },
  },
});

export const { nebulaListed, volumeChosen, volumeShown, draftLost, draftBaked, nebulaFailed } =
  nebulaSlice.actions;
export default nebulaSlice.reducer;
