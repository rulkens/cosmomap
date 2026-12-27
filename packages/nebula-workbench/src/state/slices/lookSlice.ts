import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { NebulaLook } from '../../../../../src/@types/data/nebula/NebulaLook';
import type { LookState } from '../../../@types/state/LookState';

const INITIAL: LookState = { edited: null, saved: null, justSaved: false, error: null };

const lookSlice = createSlice({
  name: 'look',
  initialState: INITIAL as LookState,
  reducers: {
    lookLoaded(_state, { payload }: PayloadAction<NebulaLook>) {
      return { ...INITIAL, edited: payload, saved: payload };
    },
    lookPatched(state, { payload }: PayloadAction<Partial<NebulaLook>>) {
      if (!state.edited) return;
      Object.assign(state.edited, payload);
      state.justSaved = false;
      state.error = null;
    },
    lookSaved(state, { payload }: PayloadAction<NebulaLook>) {
      return { ...state, saved: payload, justSaved: true, error: null };
    },
    lookSaveFailed(state, { payload }: PayloadAction<string>) {
      return { ...state, error: payload };
    },
  },
});

export const { lookLoaded, lookPatched, lookSaved, lookSaveFailed } = lookSlice.actions;
export default lookSlice.reducer;
