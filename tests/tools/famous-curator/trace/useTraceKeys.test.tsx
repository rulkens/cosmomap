// @vitest-environment jsdom
import { cleanup, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { selectionChanged } from '../../../../tools/famous-curator/ui/state/selection/selectionSlice';
import { useTraceKeys } from '../../../../tools/famous-curator/ui/trace/hooks/useTraceKeys';
import { arm } from '../../../utils/galaxy/structure/edit/editorOn';
import { sessionOf } from './sessionOf';
import { traceStoreWith } from './traceStoreWith';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/** The keys over a store drawing an arm, and a focused element of `html`. */
function focused(html: string) {
  const store = traceStoreWith([]);
  const session = sessionOf(store);
  renderHook(() => useTraceKeys(session));
  const draft = [0, 0.4].map((angle) => ({ angle, radius: 0.5 }));
  store.dispatch(selectionChanged({ tool: 'draw', draft }));
  document.body.innerHTML = html;
  const element = document.body.firstElementChild as HTMLElement;
  element.focus();
  return { store, element };
}

describe('useTraceKeys', () => {
  it('leaves Enter to a focused button', () => {
    const { store, element } = focused('<button>Arm</button>');
    expect(fireEvent.keyDown(element, { key: 'Enter' })).toBe(true);
    expect(store.getState().selection.draft).toHaveLength(2);
  });

  it.each(['<input type="range">', '<input type="radio">', '<select></select>'])(
    'leaves the arrows to %s',
    (html) => {
      const { element } = focused(html);
      expect(fireEvent.keyDown(element, { key: 'ArrowDown' })).toBe(true);
    },
  );

  it('keeps its letters over a focused button', () => {
    const { store, element } = focused('<button>Arm</button>');
    fireEvent.keyDown(element, { key: 'Escape' });
    expect(store.getState().selection.draft).toHaveLength(0);
  });

  it('runs undo and redo from the modifier keys', () => {
    const { store } = focused('<div></div>');
    fireEvent.keyDown(window, { key: 'z', metaKey: true });
    expect(store.getState().selection.draft).toHaveLength(1);
  });

  it('makes one undo step of a held key, and the next press its own', () => {
    const store = traceStoreWith([arm('arm-1')]);
    const session = sessionOf(store);
    renderHook(() => useTraceKeys(session));
    store.dispatch(selectionChanged({ pick: { type: 'curve', id: 'arm-1', node: null } }));
    for (const repeat of [false, true, true]) fireEvent.keyDown(window, { key: '=', repeat });
    fireEvent.keyUp(window, { key: '=' });
    fireEvent.keyDown(window, { key: '=' });
    fireEvent.keyUp(window, { key: '=' });
    expect(store.getState().document.history.past).toHaveLength(2);
  });
});
