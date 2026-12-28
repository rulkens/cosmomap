import { createSlice } from '@reduxjs/toolkit';
import { initialState } from './initialState';

/** cosmicStructures — its switches are written through the generic `setVisibility` only. */
export const cosmicStructuresSlice = createSlice({
  name: 'settings/cosmicStructures',
  reducerPath: 'cosmicStructures',
  initialState,
  reducers: {},
});
