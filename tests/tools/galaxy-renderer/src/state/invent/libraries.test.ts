/** Risk: one dropped connection, and inventing stays broken until a reload. */
import { afterEach, expect, it, vi } from 'vitest';
import { loadGalaxyIrregulars } from '../../../../../../tools/galaxy-renderer/src/state/invent/loadGalaxyIrregulars';

afterEach(() => vi.unstubAllGlobals());

it('the irregular library is fetched again after a failure', async () => {
  const fetch = vi.fn(async () => Promise.reject(new TypeError('Failed to fetch')));
  vi.stubGlobal('fetch', fetch);
  await expect(loadGalaxyIrregulars()).rejects.toThrow('Failed to fetch');
  await expect(loadGalaxyIrregulars()).rejects.toThrow('Failed to fetch');
  expect(fetch).toHaveBeenCalledTimes(2);
});
