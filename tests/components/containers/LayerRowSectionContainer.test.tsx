// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import LayerRowSectionContainer from '../../../src/components/containers/LayerRowSectionContainer';
import { APP_SECTION_ROWS } from '../../../src/compositions/appLayerRows';
import { createTestStore } from '../../support/createTestStore';

describe('LayerRowSectionContainer', () => {
  it('the header switch turns the section off and on, leaving its parts as they were', () => {
    const { store } = createTestStore();
    const before = store.getState().settings.galaxyCatalogs;
    const { container } = render(
      <Provider store={store}>
        <LayerRowSectionContainer row={APP_SECTION_ROWS.find((row) => row.toggle === 'survey')!} />
      </Provider>,
    );
    const header = container.querySelector<HTMLInputElement>('input[type=checkbox]')!;

    fireEvent.click(header);
    expect(store.getState().settings.galaxyCatalogs.enabled).toBe(false);
    fireEvent.click(header);
    expect(store.getState().settings.galaxyCatalogs.enabled).toBe(true);
    expect(store.getState().settings.galaxyCatalogs.items).toBe(before.items);
  });
});
