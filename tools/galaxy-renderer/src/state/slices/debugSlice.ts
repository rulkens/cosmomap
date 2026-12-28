/** debugSlice — the debug layers and the distance fade; opening a galaxy turns them off again. */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DebugState } from '../../../@types/state/DebugState';
import { DEFAULT_DEBUG_STATE } from '../../data/defaultDebugState';
import { documentOpened } from './documentSlice';
import { withRestored } from '../../utils/withRestored';
import { valuesRestored } from '../valuesRestored';

const debugSlice = createSlice({
  name: 'debug',
  initialState: DEFAULT_DEBUG_STATE,
  reducers: {
    debugPatched: (debug, { payload }: PayloadAction<Partial<DebugState>>) => {
      Object.assign(debug, payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(valuesRestored, (debug, { payload }) => withRestored(debug, 'debug', payload));
    builder.addCase(documentOpened, () => DEFAULT_DEBUG_STATE);
  },
});

export const { debugPatched } = debugSlice.actions;
export default debugSlice.reducer;
