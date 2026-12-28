// @vitest-environment jsdom
// Risk: a gesture in the structure mode writes what the person did not ask for, or takes more
// (or less) with one Esc or one undo than they did.
import { act, cleanup, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import {
  documentOpened,
  editUndone,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { editingChanged } from '../../../../../tools/galaxy-renderer/src/state/slices/structureSlice';
import { runStructureCommand } from '../../../../../tools/galaxy-renderer/src/state/structure/runStructureCommand';
import { useStructureDrag } from '../../../../../tools/galaxy-renderer/src/ui/StructureMode/hooks/useStructureDrag';
import { useStructureSession } from '../../../../../tools/galaxy-renderer/src/ui/StructureMode/hooks/useStructureSession';
import { useWidthWheel } from '../../../../../tools/galaxy-renderer/src/ui/StructureSvg/hooks/useWidthWheel';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const first: GalaxyDocument = { version: 7, galaxy: barredGalaxy, look: DEFAULT_GALAXY_LOOK };
const second: GalaxyDocument = { ...first, galaxy: { ...barredGalaxy, id: 'second' } };
const held = { type: 'curve', id: 'arm-1', node: 2 } as const;

let store: ReturnType<typeof createGalaxyStore>;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(Provider, { store, children });
const history = () => store.getState().document.galaxy!;
const pick = () => {
  const { editing } = store.getState().structure;
  store.dispatch(editingChanged({ ...editing, pick: held }));
};
const to = { angle: 1, radius: 0.5 };
const frame = () => act(() => void vi.advanceTimersByTime(20));

beforeEach(() => {
  vi.useFakeTimers();
  store = createGalaxyStore();
  store.dispatch(documentOpened(first));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('a drag in the structure mode', () => {
  it('on the line, cancelled, puts back the pick and keeps the redo', () => {
    pick();
    runStructureCommand(store, { type: 'setPointWidth', node: 2, width: 0.2 });
    store.dispatch(editUndone());
    const before = history();
    const drag = renderHook(useStructureDrag, { wrapper }).result.current;
    drag.pressLine(4.5, to, false);
    drag.point({ ...to, radius: 0.6 });
    frame();
    expect(history().now).not.toBe(before.now);
    expect(drag.cancel()).toBe(true);
    expect(history().now).toBe(before.now);
    expect(history().future).toEqual(before.future);
    expect(store.getState().structure.editing.pick).toEqual(held);
  });

  it('ends when another galaxy opens', () => {
    pick();
    const drag = renderHook(useStructureDrag, { wrapper }).result.current;
    drag.grab({ type: 'node', node: 2 });
    store.dispatch(documentOpened(second));
    drag.point(to);
    frame();
    drag.release();
    expect(history().now).toBe(second.galaxy);
  });
});

describe('a held key', () => {
  const key = (type: 'keydown' | 'keyup') =>
    act(() => void window.dispatchEvent(new KeyboardEvent(type, { key: '=' })));

  it('is one undo step, and the next press another', () => {
    pick();
    renderHook(() => useStructureSession(null, null), { wrapper });
    key('keydown');
    key('keydown');
    key('keydown');
    key('keyup');
    expect(history().past).toHaveLength(1);
    key('keydown');
    key('keyup');
    expect(history().past).toHaveLength(2);
  });
});

describe('the wheel over a point', () => {
  it('stays with the curve it began on', () => {
    const onWidth = vi.fn();
    renderHook(() => useWidthWheel(onWidth, vi.fn()));
    const point = document.body.appendChild(document.createElement('i'));
    point.dataset.point = '2';
    point.dataset.curveId = 'arm-1';
    const roll = () => point.dispatchEvent(new WheelEvent('wheel', { deltaY: -10, bubbles: true }));
    roll();
    point.dataset.curveId = 'arm-2';
    roll();
    expect(onWidth.mock.calls.map(([curve, node]) => [curve, node])).toEqual([
      ['arm-1', 2],
      ['arm-1', 2],
    ]);
    point.remove();
  });
});
