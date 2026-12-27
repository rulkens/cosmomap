/** documentSlice — the open galaxy, its undo, and its look. */
import { createSlice, original, type PayloadAction } from '@reduxjs/toolkit';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import type { GalaxyLook } from '../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { pushHistory } from '../../../../../src/utils/history/pushHistory';
import { redoHistory } from '../../../../../src/utils/history/redoHistory';
import { startHistory } from '../../../../../src/utils/history/startHistory';
import { undoHistory } from '../../../../../src/utils/history/undoHistory';
import type { History } from '../../../../../src/@types/history/History';
import type { DocumentState } from '../../../@types/state/DocumentState';
import { applyGalaxyParams } from '../document/applyGalaxyParams';
import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';
import type { FieldLook } from '../../../../../src/layers/milkyWay/document/@types/look/FieldLook';
import type { FieldQuality } from '../../../../../src/layers/milkyWay/document/@types/look/FieldQuality';
import type { SpriteCloudLook } from '../../../../../src/layers/milkyWay/document/@types/look/SpriteCloudLook';
import { withRestored } from '../../utils/withRestored';
import { valuesRestored } from '../valuesRestored';
import { withLinkedCurves } from '../../link/withLinkedCurves';

const INITIAL: DocumentState = { galaxy: null, look: DEFAULT_GALAXY_LOOK };

const documentSlice = createSlice({
  name: 'document',
  initialState: INITIAL,
  // Whole values returned: immer's drafts reject a galaxy's readonly lists.
  reducers: {
    documentOpened: (_, { payload }: PayloadAction<GalaxyDocument>): DocumentState => ({
      galaxy: startHistory(payload.galaxy),
      look: payload.look,
    }),
    /** Pushes of one `step` in a row are one undo entry. */
    galaxyEdited: (state, { payload }: PayloadAction<{ galaxy: Galaxy; step: string }>) => {
      // Not the draft: `withLinkedCurves` tells an arm edit by identity.
      const { galaxy, look } = original(state) as DocumentState;
      if (!galaxy) return state as DocumentState;
      const written = withLinkedCurves(galaxy.now, payload.galaxy);
      return { look, galaxy: pushHistory(galaxy, written, payload.step) };
    },
    /** A drag given up: the history as it was before the drag, so the redo it dropped is back. */
    editCancelled: (
      state,
      { payload }: PayloadAction<{ step: string; before: History<Galaxy> }>,
    ) => {
      const { galaxy, look } = state as DocumentState;
      return galaxy?.step === payload.step
        ? { look, galaxy: { ...payload.before, step: null } }
        : (state as DocumentState);
    },
    editUndone: (state) => {
      const { galaxy, look } = state as DocumentState;
      return { look, galaxy: galaxy && undoHistory(galaxy) };
    },
    editRedone: (state) => {
      const { galaxy, look } = state as DocumentState;
      return { look, galaxy: galaxy && redoHistory(galaxy) };
    },
    lookModelSet: (state, { payload }: PayloadAction<GalaxyLook['model']>) => {
      const { galaxy, look } = state as DocumentState;
      return look.model === payload
        ? (state as DocumentState)
        : { galaxy, look: { ...look, model: payload } };
    },
    lookPatched: (state, { payload }: PayloadAction<Partial<GalaxyLook>>) => {
      const { galaxy, look } = state as DocumentState;
      return { galaxy, look: { ...look, ...payload } };
    },
    fieldTuningPatched: (state, { payload }: PayloadAction<Partial<FieldLook['tuning']>>) => {
      const { galaxy, look } = state as DocumentState;
      const field = { ...look.field, tuning: { ...look.field.tuning, ...payload } };
      return { galaxy, look: { ...look, field } };
    },
    fieldQualityPatched: (state, { payload }: PayloadAction<Partial<FieldQuality>>) => {
      const { galaxy, look } = state as DocumentState;
      const field = { ...look.field, quality: { ...look.field.quality, ...payload } };
      return { galaxy, look: { ...look, field } };
    },
    spriteCloudPatched: (state, { payload }: PayloadAction<Partial<SpriteCloudLook>>) => {
      const { galaxy, look } = state as DocumentState;
      const sprites = { ...look.sprites, cloud: { ...look.sprites.cloud, ...payload } };
      return { galaxy, look: { ...look, sprites } };
    },
    /** Old generator knobs (a slider, a fit step, a trace) written where the document holds them. */
    galaxyParamsApplied: (
      state,
      { payload }: PayloadAction<{ patch: Partial<GalaxyParams>; step: string }>,
    ) => {
      const { galaxy, look } = state as DocumentState;
      if (!galaxy) return state as DocumentState;
      const written = applyGalaxyParams(galaxy.now, look, payload.patch);
      return {
        look: written.look,
        galaxy:
          written.galaxy === galaxy.now
            ? galaxy
            : pushHistory(galaxy, written.galaxy, payload.step),
      };
    },
  },
  extraReducers: (builder) => {
    builder.addCase(valuesRestored, (state, { payload }) => {
      const { galaxy, look } = state as DocumentState;
      return { galaxy, look: withRestored(look, 'document.look', payload) };
    });
  },
});

export const {
  documentOpened,
  galaxyEdited,
  editCancelled,
  editUndone,
  editRedone,
  lookModelSet,
  lookPatched,
  fieldTuningPatched,
  fieldQualityPatched,
  spriteCloudPatched,
  galaxyParamsApplied,
} = documentSlice.actions;
export default documentSlice.reducer;
