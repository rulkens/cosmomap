// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createTraceDrag } from '../../../../tools/famous-curator/ui/trace/utils/createTraceDrag';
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
    drag.scrollWidth(1, 2);
    drag.scrollWidth(1, 2);
    drag.endScroll();
    const { history } = store.getState().document;
    expect(history.now.arms![0]!.nodes[1]!.width).toBeCloseTo(0.2);
    expect(history.past).toHaveLength(1);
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
});
