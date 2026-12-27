import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import reducer, {
  gestureEnded,
  pointAdded,
  pointDepthSet,
  pointMoved,
  pointPicked,
  recipeLoaded,
  reverted,
  undone,
} from '../../src/state/slices/recipeSlice';
import { parseNebulaRecipe } from '../../../../tools/nebulae/parseNebulaRecipe';

const RECIPE = parseNebulaRecipe(
  JSON.parse(readFileSync('data/nebulae/pillars-of-creation/recipe.json', 'utf8')),
);
const loaded = reducer(undefined, recipeLoaded(RECIPE));
const picked = reducer(loaded, pointPicked({ layer: 0, index: 1 }));

describe('recipeSlice', () => {
  it('one drag is one undo step', () => {
    let state = picked;
    for (const x of [100, 110, 120]) state = reducer(state, pointMoved({ x, y: 50 }));
    state = reducer(state, gestureEnded());
    state = reducer(state, pointMoved({ x: 200, y: 50 }));

    state = reducer(state, undone());
    expect(state.history!.now.layers[0]!.points[1]!.slice(0, 2)).toEqual([120, 50]);
    state = reducer(state, undone());
    expect(state.history!.now).toEqual(RECIPE);
  });

  it('revert gives the saved recipe back', () => {
    const moved = reducer(picked, pointMoved({ x: 1, y: 2 }));
    expect(reducer(moved, reverted()).history!.now).toEqual(RECIPE);
  });

  it('a point never leaves the image or zRangePc', () => {
    const [width, height] = RECIPE.image.sizePx;
    const [far, near] = RECIPE.zRangePc;
    let state = reducer(picked, pointMoved({ x: -50, y: height + 50 }));
    state = reducer(state, pointDepthSet(near + 10));
    expect(state.history!.now.layers[0]!.points[1]).toEqual([0, height, near]);
    state = reducer(state, pointDepthSet(far - 10));
    state = reducer(state, pointAdded({ x: width + 50, y: -50 }));
    expect(state.history!.now.layers[0]!.points.at(-1)!.slice(0, 2)).toEqual([width, 0]);
    expect(state.history!.now.layers[0]!.points[1]![2]).toBe(far);
  });
});
