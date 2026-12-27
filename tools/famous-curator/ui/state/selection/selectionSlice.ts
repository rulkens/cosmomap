import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { StructureEditing } from '../../../../../src/@types/galaxy/edit/StructureEditing';
import { drawingOfDoc } from '../document/drawingOfDoc';
import { structureApplied } from '../document/documentSlice';
import { galaxyLoaded, subjectCleared } from '../subject/subjectSlice';

const NOTHING: StructureEditing = {
  pick: null,
  tool: 'select',
  draft: [],
  draftParent: null,
  hover: null,
  scrolled: null,
};

export const selectionSlice = createSlice({
  name: 'selection',
  initialState: NOTHING,
  reducers: {
    selectionChanged: (state, action: PayloadAction<Partial<StructureEditing>>) => ({
      ...state,
      ...action.payload,
    }),
    hoverChanged: (state, action: PayloadAction<string | null>) => {
      state.hover = action.payload;
    },
    scrollEnded: (state) => {
      state.scrolled = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(subjectCleared, () => NOTHING)
      .addCase(galaxyLoaded, (_, { payload }) => {
        const first = drawingOfDoc(payload.doc, payload.base).arms[0];
        return {
          ...NOTHING,
          // A galaxy the tracer found nothing on opens with nothing picked, whatever was drawn since.
          pick:
            payload.base.traceCurves.length && first
              ? { type: 'curve', id: first.id, node: null }
              : null,
        };
      })
      // The hover is the pointer's, and may have moved since a drag took its snapshot.
      .addCase(structureApplied, (state, { payload }) => {
        const next = payload.result.editing;
        return next.hover === state.hover ? next : { ...next, hover: state.hover };
      });
  },
});

export const { selectionChanged, hoverChanged, scrollEnded } = selectionSlice.actions;
