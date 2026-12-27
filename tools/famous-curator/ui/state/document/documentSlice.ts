import { createSlice, original, type Draft, type PayloadAction } from '@reduxjs/toolkit';
import type { StructureResult } from '../../../../../src/@types/galaxy/edit/StructureResult';
import type { GalaxyOutline } from '../../../../../src/@types/galaxy/GalaxyOutline';
import { centreParts } from '../../../../../src/utils/galaxy/structure/centreParts';
import { redoHistory } from '../../../../../src/utils/history/redoHistory';
import { startHistory } from '../../../../../src/utils/history/startHistory';
import { undoHistory } from '../../../../../src/utils/history/undoHistory';
import type { DiscAlignment } from '../../../@types/trace/DiscAlignment';
import type { TraceDoc } from '../../../@types/trace/TraceDoc';
import type { TraceDocBase } from '../../../@types/trace/TraceDocBase';
import type { TraceState } from '../../../@types/trace/TraceState';
import { placeDisc } from '../../trace/utils/placeDisc';
import { galaxyLoaded, subjectCleared } from '../subject/subjectSlice';
import { docAfter } from './docAfter';
import { centreOf } from './utils/centreOf';
import { editing } from './utils/editing';
import { stepHistory } from './utils/stepHistory';
import { withDrawnDisc } from './utils/withDrawnDisc';

export const EMPTY_TRACE_STATE: TraceState = {
  history: startHistory<TraceDoc>({ alignment: { rotationDeg: 0, scale: 1 }, drawnDisc: null }),
  stroke: null,
  revision: 0,
  base: { traceCurves: [], tracedCentre: [], recipeDisc: null },
};

export const documentSlice = createSlice({
  name: 'document',
  initialState: EMPTY_TRACE_STATE,
  reducers: {
    /** What the shared editor made of the drawing and the pick. */
    structureApplied: editing<{ result: StructureResult; step?: string }>(
      (doc, { result }, base) => docAfter(doc, base, result.drawing),
      ({ step }) => step,
    ),
    /** The stroke in hand is put back, and was never a step. */
    strokeCancelled: (draft) => {
      const state = original(draft)!;
      const { history, stroke, revision } = state;
      const was = history.past.at(-1);
      if (stroke === null || !was) return;
      return {
        ...state,
        history: { ...history, past: history.past.slice(0, -1), now: was, step: null },
        stroke: null,
        revision: revision + 1,
      };
    },
    /** The finder proposes a bar: it takes the bar's place and leaves the bulge. */
    barReplaced: editing<GalaxyOutline>((doc, bar, base) => {
      const { bulge } = centreParts(centreOf(doc, base));
      return { ...doc, centre: bulge ? [bulge, bar] : [bar] };
    }),
    doneToggled: editing<void>((doc) => ({ ...doc, done: doc.done ? undefined : true })),
    /** A disc drawn in the editor; unlike a proposal taken, it keeps the editor open. */
    discDrawn: editing(withDrawnDisc, 'disc'),
    discProposalUsed: editing(withDrawnDisc, 'disc'),
    discAligned: editing<DiscAlignment>(
      (doc, alignment, base) => placeDisc(doc, base.traceCurves, base.recipeDisc, { alignment }),
      'align',
    ),
    // Every pointer release ends one; most have none to end.
    strokeEnded: (draft) => {
      const state = original(draft)!;
      if (state.stroke === null && state.history.step === null) return;
      return { ...state, history: { ...state.history, step: null }, stroke: null };
    },
    undone: (draft) => stepHistory(draft, undoHistory),
    redone: (draft) => stepHistory(draft, redoHistory),
  },
  extraReducers: (builder) => {
    builder
      .addCase(subjectCleared, () => EMPTY_TRACE_STATE)
      .addCase(galaxyLoaded, (_, { payload }) => ({
        ...EMPTY_TRACE_STATE,
        history: startHistory(payload.doc),
        base: payload.base,
      }));
  },
});

export const {
  structureApplied,
  strokeCancelled,
  barReplaced,
  doneToggled,
  discDrawn,
  discProposalUsed,
  discAligned,
  strokeEnded,
  undone,
  redone,
} = documentSlice.actions;
