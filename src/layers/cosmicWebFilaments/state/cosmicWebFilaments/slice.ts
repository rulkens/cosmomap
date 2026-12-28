/**
 * cosmicWebFilaments — the filament-skeleton overlay Layer's settings
 * cluster: the master toggle + intensity scale, and the reducers that write
 * them.
 */

import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { initialState } from './initialState';

export const cosmicWebFilamentsSlice = createSlice({
  name: 'settings/cosmicWebFilaments',
  reducerPath: 'cosmicWebFilaments',
  initialState,
  reducers: {
    setCosmicWebFilamentsIntensity: (filaments, action: PayloadAction<number>) => {
      filaments.intensity = action.payload;
    },
  },
});

export const { setCosmicWebFilamentsIntensity } = cosmicWebFilamentsSlice.actions;
