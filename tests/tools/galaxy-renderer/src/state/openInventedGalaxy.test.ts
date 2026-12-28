/** Risk: a slow "New galaxy" lands on top of the one asked for after it. */
import { describe, expect, it, vi } from 'vitest';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { openInventedGalaxy } from '../../../../../tools/galaxy-renderer/src/state/invent/openInventedGalaxy';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const replies: ((galaxy: Galaxy) => void)[] = [];

vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/inventGalaxyInWorker', () => ({
  inventGalaxyInWorker: () => new Promise<Galaxy>((resolve) => replies.push(resolve)),
}));
vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/loadGalaxyIrregulars', () => ({
  loadGalaxyIrregulars: async () => [],
}));

describe('openInventedGalaxy', () => {
  it('drops the reply of an older click, whenever it arrives', async () => {
    const store = createGalaxyStore();
    const first = openInventedGalaxy(store.dispatch, { hubbleType: 'Sb', seed: 1, draw: {} });
    const second = openInventedGalaxy(store.dispatch, { hubbleType: 'Sc', seed: 2, draw: {} });
    await vi.waitFor(() => expect(replies).toHaveLength(2));

    replies[1]!({ ...barredGalaxy, id: 'second' });
    replies[0]!({ ...barredGalaxy, id: 'first' });
    await Promise.all([first, second]);

    expect(store.getState().document.galaxy?.now.id).toBe('second');
  });
});
