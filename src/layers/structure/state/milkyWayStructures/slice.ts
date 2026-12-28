import { createSlice } from '@reduxjs/toolkit';
import { initialState } from './initialState';

/** milkyWayStructures — its switches are written through the generic `setVisibility` only. */
export const milkyWayStructuresSlice = createSlice({
  name: 'settings/milkyWayStructures',
  reducerPath: 'milkyWayStructures',
  initialState,
  reducers: {},
});
