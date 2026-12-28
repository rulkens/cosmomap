import { describe, expect, it, vi } from 'vitest';
import { packGalaxyMaps } from '../../../../../tools/galaxy-document/utils/maps/packGalaxyMaps';
import { handBenchDocument } from '../../../../../tools/galaxy-renderer/bench/page/handBenchDocument';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { serializeGalaxyDocument } from '../../../../../tools/galaxy-document/utils/serializeGalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';

vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/inventGalaxyInWorker', () => ({
  inventGalaxyInWorker: async (hubbleType: string, seed: number) => ({
    ...stored,
    hubbleType,
    seed,
  }),
}));
vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/loadGalaxyIrregulars', () => ({
  loadGalaxyIrregulars: async () => [],
}));

const source = { kind: 'typical', from: 'a test' } as const;
const stored = {
  ...barredGalaxy,
  seed: 77,
  sources: Object.fromEntries(galaxyValueNames(barredGalaxy).map((name) => [name, source])),
} as typeof barredGalaxy;

// Map draws a document and nothing else: a bench that hands none times an empty frame.
describe('handBenchDocument', () => {
  it("hands the engine the bare address's galaxy when no file is named", async () => {
    const setDocument = vi.fn();
    await handBenchDocument({ setDocument }, null);
    expect(setDocument.mock.lastCall![0]).toMatchObject({ hubbleType: 'Sb', seed: 7 });
  });

  it('hands the engine the named file', async () => {
    const setDocument = vi.fn();
    const json = serializeGalaxyDocument({ version: 7, galaxy: stored, look: DEFAULT_GALAXY_LOOK });
    await handBenchDocument({ setDocument }, json, await packGalaxyMaps(stored.maps));
    expect(setDocument.mock.lastCall![0]).toMatchObject({ seed: 77 });
  });

  it('refuses a file that is not a document', async () => {
    await expect(handBenchDocument({ setDocument: vi.fn() }, '{"p":{}}')).rejects.toThrow();
  });
});
