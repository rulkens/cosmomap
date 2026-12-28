// @vitest-environment jsdom
/** Risk: the bloom one model opens with stays on the picture, a reset or a link of another. */
import { cleanup, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it } from 'vitest';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { DEFAULT_VIEW_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultViewState';
import { MAP_VIEW_BLOOM } from '../../../../../tools/galaxy-renderer/src/data/mapViewBloom.constants';
import { applyLinkSet } from '../../../../../tools/galaxy-renderer/src/link/applyLinkSet';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import {
  documentOpened,
  lookModelSet,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { viewPatched } from '../../../../../tools/galaxy-renderer/src/state/slices/viewSlice';
import { useRestore } from '../../../../../tools/galaxy-renderer/src/state/useRestore';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

// A link's look is read back through the parser, which wants every value's source.
const SOURCE = { kind: 'typical', from: 'a test' } as const;
const sources = Object.fromEntries(galaxyValueNames(barredGalaxy).map((name) => [name, SOURCE]));
const map: GalaxyDocument = {
  version: 7,
  galaxy: { ...barredGalaxy, sources } as typeof barredGalaxy,
  look: DEFAULT_GALAXY_LOOK,
};
const DEFAULT_BLOOM = {
  bloom: DEFAULT_VIEW_STATE.bloom,
  bloomThreshold: DEFAULT_VIEW_STATE.bloomThreshold,
};

const openMap = () => {
  const store = createGalaxyStore();
  store.dispatch(documentOpened(map));
  return store;
};

afterEach(cleanup);

describe('bloom belongs to the model on screen', () => {
  it.each(['field', 'sprites'] as const)('goes Map, %s, Map', (model) => {
    const store = openMap();
    expect(store.getState().view).toMatchObject(MAP_VIEW_BLOOM);
    store.dispatch(lookModelSet(model));
    expect(store.getState().view).toMatchObject(DEFAULT_BLOOM);
    store.dispatch(lookModelSet('map'));
    expect(store.getState().view).toMatchObject(MAP_VIEW_BLOOM);
  });

  it("resets to the current model's bloom, not the opened document's", () => {
    const store = openMap();
    store.dispatch(lookModelSet('field'));
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Provider, { store, children });
    const reset = () =>
      renderHook(() => useRestore(['view.bloom', 'view.bloomThreshold']), { wrapper }).result
        .current;
    expect(reset()).toBeUndefined();
    store.dispatch(viewPatched({ bloom: 1.3, bloomThreshold: 2 }));
    reset()!();
    expect(store.getState().view).toMatchObject(DEFAULT_BLOOM);
  });

  it.each([
    ['no bloom', {}, DEFAULT_BLOOM],
    ['its own bloom', { bloom: 0.4, bloomThreshold: 6 }, MAP_VIEW_BLOOM],
  ])('opens a link to another model that names %s', (_, v, expected) => {
    const store = openMap();
    expect(applyLinkSet(JSON.stringify({ k: { model: 'field' }, v }), store, false)).toBe('');
    expect(store.getState().document.look.model).toBe('field');
    expect(store.getState().view).toMatchObject(expected);
  });
});
