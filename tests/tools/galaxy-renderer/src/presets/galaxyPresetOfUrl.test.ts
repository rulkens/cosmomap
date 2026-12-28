import { describe, expect, it } from 'vitest';

import { galaxyPresetOfUrl } from '../../../../../tools/galaxy-renderer/src/presets/galaxyPresetOfUrl';

const url = async (): Promise<string> => '';
const presets = [{ id: 'ngc0628.json', aliases: ['m74.json'], label: '', url }];

describe('galaxyPresetOfUrl', () => {
  it('opens a link to either name of a galaxy, and nothing else', () => {
    const at = '/@fs/x/data/raw/galaxy-dust/documents';
    expect(galaxyPresetOfUrl(`${at}/m74.json`, presets)?.id).toBe('ngc0628.json');
    expect(galaxyPresetOfUrl(`${at}/ngc0628.json`, presets)?.id).toBe('ngc0628.json');
    expect(galaxyPresetOfUrl('/@fs/x/scratch/m74.json', presets)).toBeUndefined();
  });
});
