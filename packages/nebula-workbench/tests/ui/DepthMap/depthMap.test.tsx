// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it } from 'vitest';

import { parseNebulaRecipe } from '../../../../../tools/nebulae/parseNebulaRecipe';
import { createNebulaStore } from '../../../src/state/createStore';
import { nebulaListed } from '../../../src/state/slices/nebulaSlice';
import { pointPicked, recipeLoaded } from '../../../src/state/slices/recipeSlice';
import DepthMapContainer from '../../../src/ui/containers/DepthMapContainer';
import PointFieldsContainer from '../../../src/ui/containers/PointFieldsContainer';

const RECIPE = parseNebulaRecipe(
  JSON.parse(readFileSync('data/nebulae/pillars-of-creation/recipe.json', 'utf8')),
);
const [WIDTH, HEIGHT] = RECIPE.image.sizePx;
const [A, B] = RECIPE.layers[0]!.points;
// Half size on screen, so a CSS px is two image px.
const BOX = { left: 0, top: 0, width: WIDTH / 2, height: HEIGHT / 2 } as DOMRect;

function mount() {
  const store = createNebulaStore();
  store.dispatch(nebulaListed([{ id: 'pillars-of-creation', hasDraft: false }]));
  store.dispatch(recipeLoaded(RECIPE));
  store.dispatch(pointPicked({ layer: 0, index: 0 }));
  render(
    createElement(
      Provider,
      { store, children: null },
      createElement(DepthMapContainer),
      createElement(PointFieldsContainer),
    ),
  );
  const map = screen.getByRole('application');
  map.getBoundingClientRect = () => BOX;
  map.setPointerCapture = () => {};
  return { store, map, points: () => store.getState().recipe.history!.now.layers[0]!.points };
}

/** A primary-button pointer event at an image pixel; jsdom's PointerEvent carries no position. */
function pointer(map: Element, type: string, [x, y]: readonly number[]): void {
  fireEvent(map, new MouseEvent(type, { bubbles: true, clientX: x! / 2, clientY: y! / 2 }));
}

describe('DepthMap', () => {
  afterEach(cleanup);

  it('a depth typed for one point stays on it when the map picks another', () => {
    const { map, points } = mount();
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' });
    const typed = RECIPE.zRangePc[1] - 0.25;
    fireEvent.change(screen.getByRole('textbox'), { target: { value: String(typed) } });

    pointer(map, 'pointerdown', B!);

    expect(points()[0]![2]).toBeCloseTo(typed, 2);
    expect(points()[1]).toEqual(B);
  });

  it('a near miss picks the point and a drag moves it by the pointer, without a jump', () => {
    const { store, map, points } = mount();
    const count = points().length;

    pointer(map, 'pointerdown', [B![0] + 16, B![1]]);
    expect(store.getState().recipe.point).toBe(1);
    expect(points()).toHaveLength(count);

    pointer(map, 'pointermove', [B![0] + 26, B![1] + 4]);
    expect(points()[1]!.slice(0, 2)).toEqual([B![0] + 10, B![1] + 4]);
    expect(points()[0]).toEqual(A);
  });
});
