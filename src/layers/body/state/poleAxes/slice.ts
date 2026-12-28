import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { initialState } from './initialState';

export const poleAxesSlice = createSlice({
  name: 'settings/poleAxes',
  reducerPath: 'poleAxes',
  initialState,
  reducers: {
    setPoleAxesEnabled: (poleAxes, action: PayloadAction<boolean>) => {
      poleAxes.enabled = action.payload;
    },
  },
});

export const { setPoleAxesEnabled } = poleAxesSlice.actions;
