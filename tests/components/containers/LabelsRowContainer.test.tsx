// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import LabelsRowContainer from '../../../src/components/containers/LabelsRowContainer';
import SheetRow from '../../../src/components/SheetRow/SheetRow';
import { createTestStore } from '../../support/createTestStore';

describe('LabelsRowContainer', () => {
  it('one press switches every label off, the next every label on', () => {
    const { store } = createTestStore();
    const { getByRole } = render(
      <Provider store={store}>
        <LabelsRowContainer Row={SheetRow} />
      </Provider>,
    );
    const labels = () => {
      const { starCatalogs, milkyWay, cosmicStructures } = store.getState().settings;
      return [
        starCatalogs.items.famousStar.labelEnabled,
        milkyWay.labelEnabled,
        cosmicStructures.items.void.labelEnabled,
      ];
    };
    const button = getByRole('button', { name: 'Labels' });

    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);
    expect(labels()).toEqual([false, false, false]);
    fireEvent.click(button);
    expect(labels()).toEqual([true, true, true]);
  });
});
