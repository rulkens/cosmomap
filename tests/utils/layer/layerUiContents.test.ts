import { fake } from '../../helpers/fake';
import { describe, expect, it } from 'vitest';
import { layerUiContents } from '../../../src/utils/layer/layerUiContents';
import type { Layer } from '../../../src/@types/engine/layer/Layer';
import type { LayerDetailCard } from '../../../src/@types/engine/layer/LayerDetailCard';
import type { LayerRow } from '../../../src/@types/engine/layer/LayerRow';
import type { LayerUiEntry } from '../../../src/@types/engine/layer/LayerUiEntry';
import type { LayerUiSection } from '../../../src/@types/engine/layer/LayerUiSection';

function stubLayer(name: string, ui: readonly LayerUiEntry[]): Layer<string, unknown> {
  return fake<Layer<string, unknown>>({ name, ui });
}

// Each content is its own object, so a result is checked by identity, not by shape.
const row = (): LayerRow => fake<LayerRow>({});
const debugSection = (): LayerUiSection => () => null;

describe('layerUiContents', () => {
  it('keeps only the asked slot, in layer then entry order', () => {
    const aRow1 = row();
    const aRow2 = row();
    const bRow = row();
    const aDebug = debugSection();
    const bDetail = fake<LayerDetailCard>({ type: 'b' });
    const layers = [
      stubLayer('a', [
        { slot: 'layerRow', content: aRow1 },
        { slot: 'debug', content: aDebug },
        { slot: 'layerRow', content: aRow2 },
      ]),
      stubLayer('b', [
        { slot: 'layerRow', content: bRow },
        { slot: 'detailCard', content: bDetail },
      ]),
    ];

    expect(layerUiContents(layers, 'layerRow')).toEqual([aRow1, aRow2, bRow]);
    expect(layerUiContents(layers, 'debug')).toEqual([aDebug]);
    expect(layerUiContents(layers, 'detailCard')).toEqual([bDetail]);
  });

  it('returns an empty list when no Layer declares ui', () => {
    const layers = [fake<Layer<string, unknown>>({ name: 'a' })];
    expect(layerUiContents(layers, 'layerRow')).toEqual([]);
  });
});
