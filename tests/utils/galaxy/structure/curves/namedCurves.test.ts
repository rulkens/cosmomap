/**
 * Risk: two curves of a galaxy share a name, and an edit of one bends the light of the other.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyCurve } from '../../../../../src/@types/galaxy/GalaxyCurve';
import { namedCurves } from '../../../../../src/utils/galaxy/structure/curves/namedCurves';

const curve = (kind: GalaxyCurve['kind']): GalaxyCurve => ({
  kind,
  parent: null,
  significance: 1,
  nodes: [],
});

describe('namedCurves', () => {
  it('gives unique names, counted per kind', () => {
    const named = namedCurves([curve('arm'), curve('spur'), curve('arm')]);
    expect(named.map((c) => c.id)).toEqual(['arm-1', 'spur-1', 'arm-2']);
  });
});
