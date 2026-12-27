/** structureSlice — what is picked and drawn in the structure mode. */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { StructureDrawing } from '../../../../../src/@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../../src/@types/galaxy/edit/StructureEditing';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { StructureState } from '../../../@types/state/StructureState';
import { DEFAULT_STRUCTURE_STATE } from '../../data/defaultStructureState';
import { documentOpened } from './documentSlice';
import { editingStructureSet } from './uiSlice';

const structureSlice = createSlice({
  name: 'structure',
  initialState: DEFAULT_STRUCTURE_STATE,
  // Whole values returned: immer's drafts reject the readonly lists inside.
  reducers: {
    editingChanged: (state, { payload }: PayloadAction<StructureEditing>): StructureState => ({
      ...(state as StructureState),
      editing: payload,
    }),
    strokeMoved: (
      state,
      { payload }: PayloadAction<{ from: Galaxy; centre: StructureDrawing['centre'] | null }>,
    ): StructureState => {
      const held = state as StructureState;
      return {
        ...held,
        strokeFrom: held.strokeFrom ?? payload.from,
        heldCentre: payload.centre ?? held.heldCentre,
      };
    },
    strokeOver: (state): StructureState => ({
      ...(state as StructureState),
      strokeFrom: null,
      heldCentre: null,
    }),
    tiltedSet: (state, { payload }: PayloadAction<boolean>) => {
      state.tilted = payload;
    },
  },
  extraReducers: (builder) => {
    // What was picked belongs to one visit to one galaxy.
    builder.addCase(documentOpened, () => DEFAULT_STRUCTURE_STATE);
    builder.addCase(editingStructureSet, () => DEFAULT_STRUCTURE_STATE);
  },
});

export const { editingChanged, strokeMoved, strokeOver, tiltedSet } = structureSlice.actions;
export default structureSlice.reducer;
