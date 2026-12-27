import { describe, expect, it } from 'vitest';

import { listGalaxyPresets } from '../../../../../tools/galaxy-renderer/src/presets/listGalaxyPresets';

const url = async (): Promise<string> => '';

describe('listGalaxyPresets', () => {
  it('names documents from the seed or their catalogue number, in natural order', () => {
    const listed = listGalaxyPresets({
      '../documents/m100.json': url,
      '../documents/m99.json': url,
      '../documents/ngc1300.json': url,
    });

    expect(listed.map((preset) => preset.label)).toEqual([
      'M99 · NGC 4254',
      'M100 · NGC 4321',
      'NGC 1300',
    ]);
  });

  it('lists a galaxy filed under two names once, as the measured one', () => {
    const listed = listGalaxyPresets({
      '../documents/c45.json': url,
      '../documents/m74.json': url,
      '../documents/m74-dust-only.json': url,
      '../documents/ngc0628.json': url,
      '../documents/ngc5248.json': url,
    });

    expect(listed.map(({ id, label, aliases }) => ({ id, label, aliases }))).toEqual([
      { id: 'ngc5248.json', label: 'C45 · NGC 5248', aliases: ['c45.json'] },
      { id: 'ngc0628.json', label: 'M74 · NGC 628', aliases: ['m74.json'] },
      { id: 'm74-dust-only.json', label: 'M74 · NGC 628 (dust only)', aliases: [] },
    ]);
  });
});
