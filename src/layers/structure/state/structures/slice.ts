import { createSlice } from '@reduxjs/toolkit';
import { initialState } from './initialState';

/** structures — its switches are written through the generic `setVisibility` only. */
export const structuresSlice = createSlice({
  name: 'settings/structures',
  reducerPath: 'structures',
  initialState,
  reducers: {},
});
