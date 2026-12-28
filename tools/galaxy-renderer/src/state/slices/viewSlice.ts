/** viewSlice — how the picture is finished, whichever model draws it. */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ViewState } from '../../../@types/state/ViewState';
import { DEFAULT_VIEW_STATE } from '../../data/defaultViewState';
import { openingBloomOf } from '../document/openingBloomOf';
import { viewStateOf } from '../document/viewStateOf';
import { documentOpened, lookModelSet } from './documentSlice';
import { withRestored } from '../../utils/withRestored';
import { valuesRestored } from '../valuesRestored';

const viewSlice = createSlice({
  name: 'view',
  initialState: DEFAULT_VIEW_STATE,
  reducers: {
    viewPatched: (view, { payload }: PayloadAction<Partial<ViewState>>) => {
      Object.assign(view, payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(valuesRestored, (view, { payload }) => withRestored(view, 'view', payload));
    builder.addCase(documentOpened, (_, { payload }) => viewStateOf(payload));
    builder.addCase(lookModelSet, (view, { payload }) => {
      Object.assign(view, openingBloomOf(payload));
    });
  },
});

export const { viewPatched } = viewSlice.actions;
export default viewSlice.reducer;
