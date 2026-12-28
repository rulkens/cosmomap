import { createSlice } from '@reduxjs/toolkit';

import { initialState } from './initialState';

/** The nebula Layer's settings cluster: the visibility toggle. */
export const nebulaeSlice = createSlice({
  name: 'settings/nebulae',
  reducerPath: 'nebulae',
  initialState,
  // No reducer: `setVisibility` writes the switch, the only field.
  reducers: {},
});
