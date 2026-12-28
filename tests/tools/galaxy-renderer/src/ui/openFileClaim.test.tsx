// @vitest-environment jsdom
/** Risk: an invention or preset still loading lands after a file was opened, and replaces it. */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it } from 'vitest';
import { claimOpen } from '../../../../../tools/galaxy-renderer/src/state/document/claimOpen';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import GalaxyFileActions from '../../../../../tools/galaxy-renderer/src/ui/GalaxyFileActions/GalaxyFileActions';

afterEach(cleanup);

it('choosing a file claims the open', () => {
  const { container } = render(
    <Provider store={createGalaxyStore()}>
      <GalaxyFileActions />
    </Provider>,
  );
  const stillWanted = claimOpen();
  const input = container.querySelector('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [new File(['{}'], 'galaxy.json')] } });
  expect(stillWanted()).toBe(false);
});
