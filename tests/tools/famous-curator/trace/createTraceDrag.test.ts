// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createTraceDrag } from '../../../../tools/famous-curator/ui/trace/utils/createTraceDrag';
import { redone, undone } from '../../../../tools/famous-curator/ui/state/document/documentSlice';
import { galaxyLoaded } from '../../../../tools/famous-curator/ui/state/subject/subjectSlice';
import { structureCommanded } from '../../../../tools/famous-curator/ui/state/structure/structureCommanded';
import type { TraceSubject } from '../../../../tools/famous-curator/@types/trace/TraceSubject';
import { traceStoreWith } from './traceStoreWith';

const nodes = [0, 0.5, 1].map((angle) => ({
  angle,
  radius: 0.3 + angle / 5,
  width: 0.05,
  contrast: 0.5,
}));
const curve = {
  id: 'arm-1',
  look: null,
  kind: 'arm' as const,
  parent: null,
  significance: 1,
  nodes,
};

describe('createTraceDrag', () => {
  it('adds a point and drags it by one press, as one undo step', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    drag.pressLine(0.5, { angle: 0.25, radius: 0.35 }, false);
    drag.point({ angle: 0.3, radius: 0.5 });
    drag.release();
    const { history } = store.getState().document;
    expect(history.now.arms![0]!.nodes[1]!.radius).toBeCloseTo(0.5);
    expect(history.past).toHaveLength(1);
  });

  it('widens a point by many wheel steps as one undo step', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    drag.scrollWidth('arm-1', 1, 2);
    drag.scrollWidth('arm-1', 1, 2);
    drag.endScroll();
    const { history } = store.getState().document;
    expect(history.now.arms![0]!.nodes[1]!.width).toBeCloseTo(0.2);
    expect(history.past).toHaveLength(1);
  });

  it('widens nothing once another curve is picked', () => {
    const store = traceStoreWith([curve, { ...curve, id: 'arm-2' }]);
    const drag = createTraceDrag(store);
    store.dispatch(
      structureCommanded({
        command: { type: 'press', pick: { type: 'curve', id: 'arm-2', node: null } },
      }),
    );
    drag.scrollWidth('arm-1', 1, 2);
    expect(store.getState().document.history.past).toHaveLength(0);
  });

  it('takes hold with the main button only', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    const press = { button: 2, stopPropagation: () => {} } as React.PointerEvent;
    drag.grab({ type: 'node', node: 1 }, press);
    drag.point({ angle: 0.3, radius: 0.9 });
    drag.release();
    expect(store.getState().document.history.past).toHaveLength(0);
  });

  it('keeps the width when a square that stood clear of its point is taken and not moved', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    const { angle, radius, width } = nodes[0]!;
    // The square sits 0.07 out along the radius, farther than half the width.
    drag.grab({ type: 'width', node: 0, slack: 0.07 - width / 2 });
    drag.point({ angle, radius: radius + 0.07 });
    drag.release();
    const { history } = store.getState().document;
    expect(history.now.arms![0]!.nodes[0]!.width).toBeCloseTo(width);
  });

  it('puts a cancelled drag back, leaving no step', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    drag.pressLine(0.5, { angle: 0.25, radius: 0.35 }, false);
    drag.point({ angle: 0.3, radius: 0.9 });
    expect(drag.cancel()).toBe(true);
    drag.release();
    const { history } = store.getState().document;
    expect(history.now.arms![0]).toBe(curve);
    expect(history.past).toHaveLength(0);
  });

  const armOf = (store: ReturnType<typeof traceStoreWith>) =>
    store.getState().document.history.now.arms![0]!;

  it('writes nothing of a held galaxy into the one opened under it', () => {
    const store = traceStoreWith([curve]);
    const other = traceStoreWith([{ ...curve, nodes: nodes.slice(0, 2) }]).getState().document;
    const drag = createTraceDrag(store);
    drag.grab({ type: 'node', node: 1 });
    drag.point({ angle: 0.3, radius: 0.5 });
    store.dispatch(
      galaxyLoaded({
        subject: { id: 'm2', photo: { disc: null } } as TraceSubject,
        width: 100,
        height: 100,
        doc: other.history.now,
        base: other.base,
      }),
    );
    drag.release();
    expect(store.getState().document.history.now).toBe(other.history.now);
  });

  it('keeps an edit made while a point is held', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    drag.grab({ type: 'node', node: 1 });
    store.dispatch(structureCommanded({ command: { type: 'scaleWidth', factor: 2 } }));
    drag.point({ angle: 0.3, radius: 0.9 });
    drag.release();
    expect(armOf(store).nodes[1]!.width).toBeCloseTo(0.1);
    expect(armOf(store).nodes[1]!.radius).toBe(nodes[1]!.radius);
  });

  it('a cancelled press on the line puts the pick back too', () => {
    const store = traceStoreWith([curve]);
    const drag = createTraceDrag(store);
    drag.grab({ type: 'node', node: 2 });
    drag.release();
    drag.pressLine(0.5, { angle: 0.25, radius: 0.35 }, false);
    drag.cancel();
    expect(store.getState().selection.pick).toEqual({ type: 'curve', id: 'arm-1', node: 2 });
  });

  it('keeps the redo history through a cancelled drag', () => {
    const store = traceStoreWith([curve]);
    store.dispatch(structureCommanded({ command: { type: 'scaleWidth', factor: 2 } }));
    store.dispatch(undone());
    const drag = createTraceDrag(store);
    drag.pressLine(0.5, { angle: 0.25, radius: 0.35 }, false);
    drag.cancel();
    store.dispatch(redone());
    expect(armOf(store).nodes[0]!.width).toBeCloseTo(0.1);
  });
});
