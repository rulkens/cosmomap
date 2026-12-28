import { describe, expect, it } from 'vitest';
import { galaxyPresetLabel } from '../../../../../tools/galaxy-renderer/src/presets/galaxyPresetLabel';

describe('galaxyPresetLabel', () => {
  it('words a file named for no catalogue', () => {
    expect(galaxyPresetLabel('milky-way.json')).toBe('Milky Way');
    expect(galaxyPresetLabel('milky-way-app.json')).toBe('Milky Way App');
  });
});
