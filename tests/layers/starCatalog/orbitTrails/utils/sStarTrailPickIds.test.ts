import { describe, expect, it } from 'vitest';
import { S_STAR_ORBITAL_ELEMENTS } from '../../../../../src/layers/starCatalog/bodies/sStarOrbitalElements';
import { sStarTrailPickIds } from '../../../../../src/layers/starCatalog/orbitTrails/utils/sStarTrailPickIds';
import { starCatalogSelectionRow } from '../../../../../src/layers/starCatalog/selection/starCatalogSelectionRow';
import { SEEDED_STAR_CATALOGS } from '../../../../../src/layers/starCatalog/seededStars/data/seededStarCatalogs';
import { STAR_CATALOG_SOURCE_ROWS } from '../../../../../src/layers/starCatalog/sources/starCatalogSourceRows';
import { unpackPick } from '../../../../../src/data/selectionEncoding';
import { catalogPickCodes } from '../../../../../src/utils/picking/catalogPickCodes';
import { testPickCode } from '../../../../support/testPickCode';

describe('sStarTrailPickIds', () => {
  it('gives every trail row a pick id the star selection row resolves back to that star', () => {
    const pickCodes = catalogPickCodes(STAR_CATALOG_SOURCE_ROWS, testPickCode('starCatalog'));
    const pickIds = sStarTrailPickIds(pickCodes);
    const row = starCatalogSelectionRow({ pickCodes, surveys: new Map(), chunkStreams: new Map() });
    for (const { id } of S_STAR_ORBITAL_ELEMENTS) {
      const ref = row.resolvePick(unpackPick(pickIds.get(id)!)!)!;
      expect(ref.source).toBe('sStar');
      expect(SEEDED_STAR_CATALOGS.sStar[ref.index]!.id).toBe(id);
    }
  });
});
