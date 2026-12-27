import { describe, it, expect } from 'vitest';
import { cardAliases } from '../../../../src/components/CommandPalette/utils/cardAliases';
import type { PaletteCard } from '../../../../src/@types/palette/PaletteCard';
import type { LayerSearchEntry } from '../../../../src/@types/engine/layer/LayerSearchEntry';

const M31: LayerSearchEntry = {
  id: 'm31',
  names: ['M31', 'NGC 224', 'Andromeda Galaxy'],
  class: 'primary',
};

describe('cardAliases', () => {
  it("a focus card lists its row's other names", () => {
    const card: PaletteCard = {
      id: 'm31',
      label: 'Andromeda Galaxy',
      blurb: 'TODO',
      action: { kind: 'focus', focusId: 'm31' },
    };
    expect(cardAliases(card, [M31])).toEqual(['M31', 'NGC 224']);
  });

  it('a focus card with no row has no aliases', () => {
    const card: PaletteCard = {
      id: 'body-earth',
      label: 'Earth',
      blurb: 'TODO',
      action: { kind: 'focus', focusId: 'body-earth' },
    };
    expect(cardAliases(card, [M31])).toEqual([]);
  });
});
