import { describe, expect, it } from 'vitest';
import { BODY_TRAIL_ELEMENTS } from '../../../../../src/layers/body/orbitTrails/data/bodyTrailElements';
import { bodyTrailPickIds } from '../../../../../src/layers/body/orbitTrails/utils/bodyTrailPickIds';
import { bodySelectionRow } from '../../../../../src/layers/body/selection/bodySelectionRow';
import { unpackPick } from '../../../../../src/data/selectionEncoding';
import { bodyPickCodes } from '../../../../support/layerPickCodes';

describe('bodyTrailPickIds', () => {
  it('gives every trail row a pick id the body selection row resolves back to that body', () => {
    const pickCodes = bodyPickCodes();
    const pickIds = bodyTrailPickIds(pickCodes);
    const row = bodySelectionRow({ pickCodes });
    for (const { id } of BODY_TRAIL_ELEMENTS) {
      expect(row.resolvePick(unpackPick(pickIds.get(id)!)!)).toEqual({ type: 'body', id });
    }
  });
});
