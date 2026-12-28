// @vitest-environment jsdom

/** The dust row's view select, driven through the store (fireEvent.click:
 *  jsdom's change event leaves a controlled checkbox's `checked` alone). */

import { describe, it, expect } from 'vitest';
import { act, render, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import InterstellarDustSectionContainer from '../../../../../src/layers/interstellarDust/controls/ui/InterstellarDustSectionContainer';
import { createTestStore } from '../../../../support/createTestStore';
import { selectInterstellarDust } from '../../../../../src/layers/interstellarDust/state/interstellarDust/selectors';
import { writeInterstellarDust } from '../../../../../src/layers/interstellarDust/state/interstellarDust/slice';

const renderSection = () => {
  const { store } = createTestStore();
  const view = render(
    <Provider store={store}>
      <InterstellarDustSectionContainer />
    </Provider>,
  );
  return { store, ...view };
};

describe('InterstellarDustSectionContainer', () => {
  // The DebugPanel's select writes the same setting: this one must follow it, not hold its own.
  it('the View select writes the view and follows it when it changes elsewhere', () => {
    const { store, getByLabelText } = renderSection();
    const select = getByLabelText('View') as HTMLSelectElement;
    expect([...select.options].map((o) => o.text)).toEqual(['Extinction', 'Glow', 'Density']);
    expect(select.value).toBe('extinction');

    fireEvent.change(select, { target: { value: 'density' } });
    expect(selectInterstellarDust(store.getState()).view).toBe('density');

    act(() => {
      store.dispatch(writeInterstellarDust({ view: 'glow' }));
    });
    expect(select.value).toBe('glow');
  });
});
