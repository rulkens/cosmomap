// @vitest-environment jsdom

/**
 * CosmicStructuresSectionContainer: each ring checkbox reads and writes its own store switch, and
 * shows the loaded count.
 */

import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import CosmicStructuresSectionContainer from '../../../../../src/layers/structure/controls/ui/CosmicStructuresSectionContainer';
import { createTestStore as createAppStore } from '../../../../support/createTestStore';
import { selectCosmicStructureItems } from '../../../../../src/layers/structure/state/cosmicStructures/selectors';
import { setVisibility } from '../../../../../src/state/settings/setVisibilityAction';
import { factsReported, layerFactsSeeded } from '../../../../../src/state/engine/engineSlice';
import type { AppStore } from '../../../../../src/store/types';

function makeWrapper(store: AppStore) {
  return ({ children }: { children: ReactNode }) => createElement(Provider, { store, children });
}

describe('CosmicStructuresSectionContainer', () => {
  it('reflects a per-category enabled=false from pre-seeded store state', () => {
    const { store } = createAppStore();
    // Disable 'galaxy-cluster' before rendering so the checkbox must read from the store.
    store.dispatch(
      setVisibility({
        cluster: 'cosmicStructures',
        item: 'galaxy-cluster',
        field: 'enabled',
        on: false,
      }),
    );

    const { container } = render(createElement(CosmicStructuresSectionContainer, null), {
      wrapper: makeWrapper(store),
    });

    const clusterCheckbox = container.querySelector<HTMLInputElement>(
      '#toggle-marker-galaxy-cluster',
    );
    expect(clusterCheckbox).not.toBeNull();
    expect(clusterCheckbox!.checked).toBe(false);
  });

  it('writes the store when a category checkbox is toggled', () => {
    const { store } = createAppStore();
    // Confirm initial state: cluster.enabled is true.
    expect(selectCosmicStructureItems(store.getState())['galaxy-cluster'].enabled).toBe(true);

    const { container } = render(createElement(CosmicStructuresSectionContainer, null), {
      wrapper: makeWrapper(store),
    });

    const clusterCheckbox = container.querySelector<HTMLInputElement>(
      '#toggle-marker-galaxy-cluster',
    )!;
    expect(clusterCheckbox).not.toBeNull();
    // cluster starts enabled (checked); a click dispatches enabled=false.
    // fireEvent.click is the reliable trigger for controlled checkboxes in jsdom.
    fireEvent.click(clusterCheckbox);

    expect(selectCosmicStructureItems(store.getState())['galaxy-cluster'].enabled).toBe(false);
  });

  it("reads the structure Layer's counts fact and forwards it to the section body", () => {
    const { store } = createAppStore();
    store.dispatch(
      layerFactsSeeded({ layer: 'structure', facts: { counts: {}, searchList: [], bulk: 'idle' } }),
    );
    store.dispatch(
      factsReported({ layer: 'structure', patch: { counts: { 'galaxy-cluster': 42 } } }),
    );

    const { container } = render(createElement(CosmicStructuresSectionContainer, null), {
      wrapper: makeWrapper(store),
    });

    const clusterLabel = container.querySelector<HTMLLabelElement>(
      'label[for="toggle-marker-galaxy-cluster"]',
    );
    expect(clusterLabel).not.toBeNull();
    expect(clusterLabel!.textContent).toContain('42');
  });
});
