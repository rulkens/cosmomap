import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { pushHistory } from '../../../../../src/utils/history/pushHistory';
import { redoHistory } from '../../../../../src/utils/history/redoHistory';
import { startHistory } from '../../../../../src/utils/history/startHistory';
import { undoHistory } from '../../../../../src/utils/history/undoHistory';
import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { History } from '../../../../../src/@types/history/History';
import type { PointAddress } from '../../../@types/recipe/PointAddress';
import type { RecipeState } from '../../../@types/state/RecipeState';
import { moveRecipePoint } from '../../utils/recipe/moveRecipePoint';

const INITIAL: RecipeState = {
  history: null,
  saved: null,
  layer: 0,
  point: null,
  justSaved: false,
  error: null,
};

// Edits under one `step` undo at once; `gestureEnded` closes it.
function edited(
  state: RecipeState,
  step: string,
  change: (now: NebulaRecipe) => NebulaRecipe,
): RecipeState {
  if (!state.history) return state;
  const history = pushHistory(state.history, change(state.history.now), step);
  return { ...state, history, justSaved: false, error: null };
}

function travelled(
  state: RecipeState,
  travel: (history: History<NebulaRecipe>) => History<NebulaRecipe>,
): RecipeState {
  if (!state.history) return state;
  const history = travel(state.history);
  // The pick survives, unless the step took its point away.
  const { length } = history.now.layers[state.layer]!.points;
  const point = state.point !== null && state.point < length ? state.point : null;
  return { ...state, history, point, justSaved: false };
}

const recipeSlice = createSlice({
  name: 'recipe',
  initialState: INITIAL as RecipeState,
  // Every case returns a new state: recipes are whole values the history holds by reference.
  reducers: {
    recipeLoaded: (_state, { payload }: PayloadAction<NebulaRecipe>) => ({
      ...INITIAL,
      history: startHistory(payload),
      saved: payload,
    }),
    layerPicked: (state, { payload }: PayloadAction<number>) => ({
      ...(state as RecipeState),
      layer: payload,
      point: null,
    }),
    pointPicked: (state, { payload }: PayloadAction<PointAddress>) => ({
      ...(state as RecipeState),
      layer: payload.layer,
      point: payload.index,
    }),
    // The new point takes the depth of its layer's nearest point on the image.
    pointAdded: (state, { payload }: PayloadAction<{ x: number; y: number }>) => {
      const current = state as RecipeState;
      const layer = current.history?.now.layers[current.layer];
      if (!layer) return current;
      const away = ([x, y]: readonly number[]) => Math.hypot(x! - payload.x, y! - payload.y);
      const [, , z] = [...layer.points].sort((a, b) => away(a) - away(b))[0]!;
      const at = { layer: current.layer, index: layer.points.length };
      const next = edited(current, 'gesture', (now) =>
        moveRecipePoint(
          {
            ...now,
            layers: now.layers.map((entry, i) =>
              i === at.layer ? { ...entry, points: [...entry.points, [0, 0, 0]] } : entry,
            ),
          },
          at,
          [payload.x, payload.y, z],
        ),
      );
      return { ...next, point: at.index };
    },
    pointMoved: (state, { payload }: PayloadAction<{ x: number; y: number }>) => {
      const current = state as RecipeState;
      const { layer, point } = current;
      if (point === null) return current;
      return edited(current, 'gesture', (now) =>
        moveRecipePoint(now, { layer, index: point }, [
          payload.x,
          payload.y,
          now.layers[layer]!.points[point]![2],
        ]),
      );
    },
    pointDepthSet: (state, { payload }: PayloadAction<number>) => {
      const current = state as RecipeState;
      const { layer, point } = current;
      if (point === null) return current;
      return edited(current, 'depth', (now) => {
        const [x, y] = now.layers[layer]!.points[point]!;
        return moveRecipePoint(now, { layer, index: point }, [x, y, payload]);
      });
    },
    pointDeleted: (state) => {
      const current = state as RecipeState;
      const { layer, point } = current;
      // A layer without points does not parse.
      if (point === null || (current.history?.now.layers[layer]?.points.length ?? 0) < 2) {
        return current;
      }
      const next = edited(current, 'delete', (now) => ({
        ...now,
        layers: now.layers.map((entry, i) =>
          i === layer ? { ...entry, points: entry.points.filter((_, j) => j !== point) } : entry,
        ),
      }));
      return { ...next, point: null, history: { ...next.history!, step: null } };
    },
    dustSet: (state, { payload }: PayloadAction<Partial<NebulaRecipe['dust']>>) =>
      edited(state as RecipeState, `dust:${Object.keys(payload).join()}`, (now) => ({
        ...now,
        dust: { ...now.dust, ...payload },
      })),
    lightSet: (state, { payload }: PayloadAction<{ axis: number; value: number }>) =>
      edited(state as RecipeState, `light:${payload.axis}`, (now) => {
        const positionPc: [number, number, number] = [...now.light.positionPc];
        positionPc[payload.axis] = payload.value;
        return { ...now, light: { positionPc } };
      }),
    gestureEnded: (state) => {
      const { history } = state as RecipeState;
      return history && history.step !== null
        ? { ...(state as RecipeState), history: { ...history, step: null } }
        : (state as RecipeState);
    },
    undone: (state) => travelled(state as RecipeState, undoHistory),
    redone: (state) => travelled(state as RecipeState, redoHistory),
    reverted: (state) => {
      const current = state as RecipeState;
      if (!current.saved) return current;
      const next = edited(current, 'revert', () => current.saved!);
      return { ...next, point: null, history: { ...next.history!, step: null } };
    },
    recipeSaved: (state, { payload }: PayloadAction<NebulaRecipe>) => ({
      ...(state as RecipeState),
      saved: payload,
      justSaved: true,
      error: null,
    }),
    recipeSaveFailed: (state, { payload }: PayloadAction<string>) => ({
      ...(state as RecipeState),
      error: payload,
    }),
  },
});

export const {
  recipeLoaded,
  layerPicked,
  pointPicked,
  pointAdded,
  pointMoved,
  pointDepthSet,
  pointDeleted,
  dustSet,
  lightSet,
  gestureEnded,
  undone,
  redone,
  reverted,
  recipeSaved,
  recipeSaveFailed,
} = recipeSlice.actions;
export default recipeSlice.reducer;
