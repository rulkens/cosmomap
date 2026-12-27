// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { doneToggled } from '../../../../tools/famous-curator/ui/state/document/documentSlice';
import {
  galaxyRequested,
  viewClosed,
  viewOpened,
} from '../../../../tools/famous-curator/ui/state/list/listSlice';
import { selectionChanged } from '../../../../tools/famous-curator/ui/state/selection/selectionSlice';
import { structureCommanded } from '../../../../tools/famous-curator/ui/state/structure/structureCommanded';
import { createTraceStore } from '../../../../tools/famous-curator/ui/store/createTraceStore';
import { pressKey } from './pressKey';
import { sessionOf } from './sessionOf';
import { traceStoreWith } from './traceStoreWith';

vi.mock('../../../../tools/famous-curator/ui/trace/utils/loadTraceImages', () => ({
  loadTraceImages: async () => ({ width: 100, height: 100, photoUrl: 'blob:x' }),
}));

const disc = { centerPx: [50, 50], radiusPx: 40, paDeg: 0, axisRatio: 1 };
const requests: string[] = [];

beforeEach(() => {
  requests.length = 0;
  localStorage.clear();
  URL.revokeObjectURL = () => {};
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    requests.push(`${init?.method ?? 'GET'} ${url}`);
    const id = url.split('/').at(-1)!;
    const body =
      id === 'subjects'
        ? { subjects: ['m1', 'm2'].map((s) => ({ id: s, status: 'new' })) }
        : { id, photo: { disc }, trace: null, annotation: null, dust: null };
    return new Response(JSON.stringify(body));
  });
});
afterEach(() => vi.unstubAllGlobals());

/** A store with the first galaxy loaded through the sagas. */
async function opened() {
  const { store } = createTraceStore();
  store.dispatch(viewOpened());
  await vi.waitFor(() => expect(store.getState().subject.subject?.id).toBe('m1'));
  return store;
}

const writes = () => requests.filter((r) => !r.startsWith('GET'));

const curve = (id: string, angle: number) => ({
  id,
  look: null,
  kind: 'arm' as const,
  parent: null,
  significance: 1,
  nodes: [angle, angle + 0.2].map((a) => ({
    angle: a,
    radius: 0.5,
    width: 0.05,
    contrast: 0.5,
  })),
});

describe('trace view sagas', () => {
  it('saves nothing on a load', async () => {
    const store = await opened();
    store.dispatch(viewClosed());
    expect(writes()).toEqual([]);
  });

  it('writes a waiting change before the next galaxy is read', async () => {
    const store = await opened();
    store.dispatch(doneToggled());
    store.dispatch(galaxyRequested('m2'));
    await vi.waitFor(() => expect(store.getState().subject.subject?.id).toBe('m2'));
    expect(requests.slice(-2)).toEqual([
      'PUT /api/trace/annotation/m1',
      'GET /api/trace/subjects/m2',
    ]);
  });

  it('holds the write while changes keep coming', async () => {
    const store = await opened();
    store.dispatch(doneToggled());
    store.dispatch(doneToggled());
    store.dispatch(doneToggled());
    expect(writes()).toEqual([]);
    await vi.waitFor(() => expect(writes()).toHaveLength(1), { timeout: 2000 });
  });

  it('writes a waiting change at once on leaving', async () => {
    const store = await opened();
    store.dispatch(doneToggled());
    store.dispatch(viewClosed());
    expect(writes()).toEqual(['PUT /api/trace/annotation/m1']);
  });

  const pickArm = (id: string) => ({ type: 'curve', id, node: null }) as const;

  it('a join keeps the held arm picked whichever comes first in the list', () => {
    for (const [held, hit] of [
      ['arm-1', 'arm-2'],
      ['arm-2', 'arm-1'],
    ] as const) {
      const store = traceStoreWith([curve('arm-1', 0), curve('arm-2', 0.4)]);
      store.dispatch(selectionChanged({ pick: pickArm(held), tool: 'join' }));
      store.dispatch(structureCommanded({ command: { type: 'press', pick: pickArm(hit) } }));
      expect(store.getState().document.history.now.arms!.map((c) => c.id)).toEqual([held]);
      expect(store.getState().selection).toMatchObject({ pick: pickArm(held), tool: 'select' });
    }
  });

  it('makes the second curve picked the parent of the held one', () => {
    const store = traceStoreWith([curve('arm-1', 0), curve('arm-2', 0.4)]);
    store.dispatch(selectionChanged({ pick: pickArm('arm-2'), tool: 'parent' }));
    store.dispatch(structureCommanded({ command: { type: 'press', pick: pickArm('arm-1') } }));
    expect(store.getState().document.history.now.arms![1]!.parent).toBe('arm-1');
    expect(store.getState().selection).toMatchObject({ pick: pickArm('arm-2'), tool: 'select' });
  });

  it('survives undoing the arm a join is waiting on, and still saves', async () => {
    const store = await opened();
    for (const at of [0, 1]) {
      store.dispatch(structureCommanded({ command: { type: 'tool', tool: 'draw' } }));
      for (const angle of [at, at + 0.4]) {
        const point = { angle, radius: 0.5 };
        store.dispatch(
          structureCommanded({ command: { type: 'draftPoint', at: point, on: null } }),
        );
      }
      store.dispatch(structureCommanded({ command: { type: 'finishDraft' } }));
    }
    store.dispatch(selectionChanged({ pick: pickArm('arm-2'), tool: 'join' }));
    pressKey(sessionOf(store), 'Undo');
    expect(store.getState().selection).toMatchObject({ pick: null, tool: 'select' });
    // What a stale selection would have asked for.
    store.dispatch(selectionChanged({ pick: pickArm('arm-2'), tool: 'join' }));
    store.dispatch(structureCommanded({ command: { type: 'press', pick: pickArm('arm-1') } }));
    store.dispatch(viewClosed());
    expect(writes()).toEqual(['PUT /api/trace/annotation/m1']);
  });
});
