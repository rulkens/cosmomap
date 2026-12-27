// @vitest-environment jsdom
// Risk: the drag reads the store on the line after it dispatches. An edit or a prune that lands
// later would drop the hold, or leave a pick on something gone.
import { describe, expect, it, vi } from 'vitest';
import { undone } from '../../../../tools/famous-curator/ui/state/document/documentSlice';
import { structureCommanded } from '../../../../tools/famous-curator/ui/state/structure/structureCommanded';
import { createTraceDrag } from '../../../../tools/famous-curator/ui/trace/utils/createTraceDrag';
import { traceStoreWith } from './traceStoreWith';

const curve = {
  id: 'arm-1',
  look: null,
  kind: 'arm' as const,
  parent: null,
  significance: 1,
  nodes: [0, 0.5, 1].map((angle) => ({
    angle,
    radius: 0.3 + angle / 5,
    width: 0.05,
    contrast: 0.5,
  })),
};

const armsOf = (store: ReturnType<typeof traceStoreWith>) =>
  store.getState().document.history.now.arms!;

describe('watchStructureSaga', () => {
  it('has made the edit when dispatch returns', () => {
    const store = traceStoreWith([curve]);
    store.dispatch(structureCommanded({ command: { type: 'scaleWidth', factor: 2 } }));
    expect(armsOf(store)[0]!.nodes[0]!.width).toBeCloseTo(0.1);
  });

  it('has dropped a pick that undo takes away when dispatch returns', () => {
    const store = traceStoreWith([curve]);
    store.dispatch(structureCommanded({ command: { type: 'addArm' } }));
    expect(store.getState().selection.pick).toMatchObject({ id: armsOf(store)[1]!.id });
    store.dispatch(undone());
    expect(store.getState().selection.pick).toBeNull();
  });

  it('keeps hold of a point through a press and several moves', () => {
    vi.useFakeTimers();
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    const radius = () => armsOf(store)[0]!.nodes[1]!.radius;
    drag.pressLine(0.5, { angle: 0.25, radius: 0.35 }, false);
    // A move reads the store against what the one before it left.
    drag.point({ angle: 0.3, radius: 0.5 });
    vi.advanceTimersByTime(20);
    expect(radius()).toBeCloseTo(0.5);
    drag.point({ angle: 0.3, radius: 0.6 });
    vi.advanceTimersByTime(20);
    expect(radius()).toBeCloseTo(0.6);
    drag.release();
    expect(store.getState().document.history.past).toHaveLength(1);
    vi.useRealTimers();
  });
});
