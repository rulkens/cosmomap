import { describe, it, expect } from 'vitest';
import { toFamousSearchEntry } from '../../../../../src/layers/galaxyCatalog/search/present/toFamousSearchEntry';

const M63 = { id: 'm63', names: ['M63', 'NGC 5055'], description: 'Spiral.', type: 'Sbc' };

describe('toFamousSearchEntry', () => {
  it('searches the common name as a name, once, without retitling the row', () => {
    const commonName = 'Sunflower Galaxy';
    expect(toFamousSearchEntry({ ...M63, commonName }).names).toEqual([...M63.names, commonName]);
    expect(toFamousSearchEntry({ ...M63, commonName: 'M63' }).names).toEqual(M63.names);
  });
});
