import { describe, it, expect } from 'vitest';
import { createElement, isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LayerSearchEntry } from '../../../src/@types/engine/layer/LayerSearchEntry';
import { ROW_VIEW } from '../../../src/components/CommandPalette/paletteRows';
import { SCENE_EARTH } from '../../../src/data/bodies/sceneEarth';
import { SCENE_STARS } from '../../../src/layers/starCatalog/bodies/sceneStars';
import type { ScoredRow } from '../../../src/@types/palette/ScoredRow';

const bodyEntry = (id: string): LayerSearchEntry => ({
  id: `body-${id}`,
  class: 'primary',
  names: [id],
});

describe('ROW_VIEW layer-row leading visual', () => {
  it('a body whose focus id has a captured card shot renders as an img', () => {
    const row: ScoredRow = { kind: 'layer', entry: bodyEntry(SCENE_EARTH.id), score: 0 };
    const leading = ROW_VIEW.layer(row).leading;
    expect(isValidElement(leading) && leading.type).toBe('img');
  });

  it('a body with no captured card shot falls back to the letter glyph', () => {
    // Phobos has no card in featuredTabs.ts (Mars' moons are not featured),
    // so it must never resolve to an img with a 404'ing src.
    const row: ScoredRow = { kind: 'layer', entry: bodyEntry('phobos'), score: 0 };
    const leading = ROW_VIEW.layer(row).leading;
    expect(isValidElement(leading) && leading.type).toBe('span');
  });
});

describe('ROW_VIEW star rows', () => {
  it("renders a featured star's captured shot off its focus id", () => {
    // A star row's focus id is what the card is filed under, so the shot comes
    // straight from `cardShotUrl` — the same path bodies take. A row that fell
    // back to the body focus id would render a 404'ing img.
    const row: ScoredRow = {
      kind: 'layer',
      entry: { id: 'star-sirius', class: 'primary', names: ['Sirius'] },
      score: 0,
    };
    const leading = ROW_VIEW.layer(row).leading;
    expect(isValidElement(leading) && leading.type).toBe('img');
    expect(isValidElement(leading) && (leading.props as { src: string }).src).toBe(
      '/images/featured/star-sirius.webp',
    );
  });
});

describe('ROW_VIEW layer-row own thumbnail', () => {
  it("wins over the card shot filed under the row's focus id", () => {
    const entry: LayerSearchEntry = {
      id: 'star-sirius',
      class: 'primary',
      names: ['Sirius'],
      thumbnailUrl: '/images/own.webp',
    };
    const leading = ROW_VIEW.layer({ kind: 'layer', entry, score: 0 }).leading;
    expect(isValidElement(leading) && (leading.props as { src: string }).src).toBe(
      '/images/own.webp',
    );
  });

  it('keys two catalogs holding one galaxy apart', () => {
    const key = (chip: string) =>
      ROW_VIEW.layer({
        kind: 'layer',
        entry: { id: 'pgc-1', names: ['NGC 1'], class: 'catalog', chip },
        score: 0,
      }).key;
    expect(key('GLADE')).not.toBe(key('2MRS'));
  });
});

describe('ROW_VIEW layer rows', () => {
  const entry: LayerSearchEntry = { id: 'body-curiosity', names: ['Curiosity'], class: 'primary' };
  const secondaryOf = (e: LayerSearchEntry) =>
    renderToStaticMarkup(
      createElement('div', null, ROW_VIEW.layer({ kind: 'layer', entry: e, score: 0 }).secondary),
    );

  it('a layer row shows its entry chip, and none when omitted', () => {
    expect(secondaryOf({ ...entry, chip: 'Rover' })).toContain('Rover');
    expect(secondaryOf(entry)).toBe('<div></div>');
  });
});
