// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import WelcomeHintContainer from '../../../src/components/containers/WelcomeHintContainer';
import { createTestStore } from '../../support/createTestStore';
import { takeoverEnded, takeoverStarted } from '../../../src/state/takeover/takeoverActions';
import { dismissSplash, reopenSplash } from '../../../src/state/ui/uiSlice';

function setup(welcomed: boolean) {
  const { store } = createTestStore();
  store.dispatch(welcomed ? reopenSplash() : dismissSplash(1));
  render(
    <Provider store={store}>
      <WelcomeHintContainer phone={false} />
    </Provider>,
  );
  return store;
}

const hint = () => screen.queryByRole('note');

describe('WelcomeHintContainer', () => {
  it('shows only once a welcome screen seen this session has closed', () => {
    const store = setup(true);
    expect(hint()).toBeNull();
    act(() => void store.dispatch(dismissSplash(1)));
    expect(hint()).not.toBeNull();
  });

  it('never shows to someone who got no welcome screen', () => {
    setup(false);
    expect(hint()).toBeNull();
  });

  it('never shows once a tour has run', () => {
    const store = setup(true);
    act(() => {
      store.dispatch(dismissSplash(1));
      store.dispatch(takeoverStarted({ kind: 'tour', id: 'grandTour' }));
    });
    act(() => void store.dispatch(takeoverEnded()));
    expect(hint()).toBeNull();
  });

  it('gives up its spot while something else has the screen', () => {
    const store = setup(true);
    act(() => void store.dispatch(dismissSplash(1)));
    act(() => {
      store.dispatch(takeoverStarted({ kind: 'exhibit', id: 'observableUniverse', entry: 'fly' }));
    });
    expect(hint()).toBeNull();
  });
});
