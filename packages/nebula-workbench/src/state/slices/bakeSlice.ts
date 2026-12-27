import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BakeState } from '../../../@types/state/BakeState';

const INITIAL: BakeState = { running: false, startedAt: 0, line: '', error: null };

const bakeSlice = createSlice({
  name: 'bake',
  initialState: INITIAL as BakeState,
  reducers: {
    bakeStarted: (_state, { payload }: PayloadAction<number>) => ({
      ...INITIAL,
      running: true,
      startedAt: payload,
    }),
    bakeLine(state, { payload }: PayloadAction<string>) {
      state.line = payload;
    },
    bakeFailed(state, { payload }: PayloadAction<string>) {
      state.running = false;
      state.error = payload;
    },
    /** Done, or stopped by hand: the running command watches for either. */
    bakeEnded(state) {
      state.running = false;
    },
  },
});

export const { bakeStarted, bakeLine, bakeFailed, bakeEnded } = bakeSlice.actions;
export default bakeSlice.reducer;
