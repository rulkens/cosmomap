/** Risk: a downloaded galaxy and its maps file, chosen together, do not open. */
import { describe, expect, it } from 'vitest';
import { openedMapsOf } from '../../../../../tools/galaxy-renderer/src/state/document/openedMapsOf';

// No checkout holds this name.
const json = '{"galaxy":{"maps":{"file":"zz-picked.maps.bin"}}}';

describe('openedMapsOf', () => {
  it('takes the maps file the document names from the files picked with it', async () => {
    const picked = [new File([json], 'a.json'), new File(['abc'], 'zz-picked.maps.bin')];
    expect(await openedMapsOf(json, picked)).toEqual(new TextEncoder().encode('abc'));
  });

  it('asks for the maps file when it was not picked and the checkout has none', async () => {
    const picked = [new File([json], 'a.json'), new File(['abc'], 'other.maps.bin')];
    await expect(openedMapsOf(json, picked)).rejects.toThrow(
      'needs zz-picked.maps.bin: choose it together with the .json',
    );
  });
});
