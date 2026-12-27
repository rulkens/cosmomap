// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { centrePartName } from '../../../../tools/galaxy-editor/curves/centrePartName';
import type { StructureEditing } from '../../../../tools/galaxy-editor/@types/StructureEditing';
import { centreParts } from '../../../../src/utils/galaxy/structure/centreParts';
import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { selectionChanged } from '../../../../tools/famous-curator/ui/state/selection/selectionSlice';
import { createTraceDrag } from '../../../../tools/famous-curator/ui/trace/utils/createTraceDrag';
import { pressKey } from './pressKey';
import { sessionOf } from './sessionOf';
import { traceStoreWith } from './traceStoreWith';

function open(curves: GalaxyArmCurve[]) {
  const store = traceStoreWith(curves);
  const session = sessionOf(store);
  return { store, press: (key: string) => pressKey(session, key) };
}

/** The picked arm's point `node`. */
const holding = (node: number | null): Partial<StructureEditing> => ({
  pick: { type: 'curve', id: 'arm-1', node },
});

const arm = (angles: number[]): GalaxyArmCurve => ({
  id: 'arm-1',
  look: null,
  kind: 'arm',
  parent: null,
  significance: 1,
  nodes: angles.map((angle) => ({ angle, radius: 0.5, width: 0.05, contrast: 0.5 })),
});

/** Press Delete on one arm of `angles`, with node `node` held, and return what is left. */
function pressDelete(angles: number[], node: number | null) {
  const { store, press } = open([arm(angles)]);
  store.dispatch(selectionChanged(holding(node)));
  press('Delete');
  const { document, selection } = store.getState();
  return {
    left: document.history.now.arms!.map((c) => c.nodes.map((n) => n.angle)),
    held: selection.pick?.type === 'curve' ? selection.pick.node : null,
  };
}

describe('Delete in the trace view', () => {
  it('takes the held point, not the arm, and holds its neighbour', () => {
    expect(pressDelete([0, 1, 2], 2)).toEqual({ left: [[0, 1]], held: 1 });
    expect(pressDelete([0, 1, 2], 0).held).toBe(0);
  });

  it('keeps an arm that cannot lose its held point', () => {
    expect(pressDelete([0, 1], 1).left).toEqual([[0, 1]]);
  });

  it('takes the arm when no point is held', () => {
    expect(pressDelete([0, 1, 2], null).left).toEqual([]);
  });
});

describe('r in the trace view', () => {
  it('adds a bulge, then a bar, and Delete takes the selected one', () => {
    const { store, press } = open([]);
    const centre = () => store.getState().document.history.now.centre;
    const remove = () => {
      const part = centrePartName(centre()!, centre()![0]!);
      store.dispatch(selectionChanged({ pick: { type: 'outline', part } }));
      press('Delete');
    };
    press('r');
    press('r');
    expect(centreParts(centre()!)).toEqual({ bulge: centre()![0], bar: centre()![1] });
    remove();
    expect(centreParts(centre()!)).toEqual({ bar: centre()![0] });
    remove();
    expect(centre()).toBeUndefined();
  });
});

describe('Tab in the trace view', () => {
  it('flips only the hiding, and Delete does nothing until it is flipped back', () => {
    const { store, press } = open([arm([0, 1, 2])]);
    store.dispatch(selectionChanged(holding(0)));
    const { document, selection, view } = store.getState();
    press('Tab');
    press('Delete');
    press('Escape');
    press('Tab');
    const after = store.getState();
    expect(after.view.hidden).toBe(false);
    expect(after.document).toBe(document);
    expect(after.selection).toBe(selection);
    expect(after.view.settings).toBe(view.settings);
  });
});

describe('an edit', () => {
  it('writes only the field it changed', () => {
    const { store, press } = open([arm([0, 0.5, 1])]);
    press('r');
    const added = store.getState().document.history.now;
    press('j');
    press('t');
    const after = store.getState().document.history.now;
    expect(after.centre).toBe(added.centre);
    expect(after.arms).not.toBe(added.arms);
    expect(after.alignment).toBe(added.alignment);
  });
});

describe('undo from the keys', () => {
  it('takes back the last point of an arm being drawn, not an earlier edit', () => {
    const { store, press } = open([arm([0, 0.5, 1])]);
    press('t');
    const edited = store.getState().document.history.now;
    const points = [0.2, 0.4].map((angle) => ({ angle, radius: 0.3 }));
    store.dispatch(selectionChanged({ tool: 'draw', draft: points }));
    press('Undo');
    expect(store.getState().selection.draft).toEqual(points.slice(0, 1));
    expect(store.getState().document.history.now).toBe(edited);
  });

  it('ends a drag in hand before it undoes', () => {
    const store = traceStoreWith([arm([0, 0.5, 1])]);
    const drag = createTraceDrag(store);
    const session = { ...sessionOf(store), release: drag.release };
    drag.pressLine(0.5, { angle: 0, radius: 0.5 }, false);
    pressKey(session, 'Undo');
    drag.point({ angle: 0.9, radius: 0.9 });
    drag.release();
    expect(store.getState().document.history.now.arms![0]!.nodes).toHaveLength(3);
    expect(store.getState().document.history.now.arms![0]!.nodes[1]!.radius).toBe(0.5);
  });
});

describe('stepping to another galaxy', () => {
  it('ends the drag in hand first', () => {
    const store = traceStoreWith([]);
    let released = false;
    pressKey({ ...sessionOf(store), release: () => (released = true) }, 'n');
    expect(released).toBe(true);
  });
});
