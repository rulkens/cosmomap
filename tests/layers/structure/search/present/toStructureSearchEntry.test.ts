import { describe, it, expect } from 'vitest';
import { toStructureSearchEntry } from '../../../../../src/layers/structure/search/present/toStructureSearchEntry';
import type { StructureInfo } from '../../../../../src/@types/data/structure/StructureInfo';

const cluster: StructureInfo = {
  type: 'structure',
  id: 'galaxy-cluster-coma',
  name: 'Coma Cluster',
  category: 'galaxy-cluster',
  abell: 'A1656',
  worldPos: [1, 2, 3],
  featured: true,
  description: 'The nearest rich cluster.',
  physicalRadiusMpc: 2,
};

const supercluster: StructureInfo = {
  type: 'structure',
  id: 'supercluster-shapley',
  name: 'Shapley Supercluster',
  category: 'supercluster',
  worldPos: [4, 5, 6],
  featured: true,
  physicalRadiusMpc: 30,
};

describe('toStructureSearchEntry', () => {
  it('a curated cluster is a primary row with its Abell number as a second name and its shot', () => {
    expect(toStructureSearchEntry(cluster)).toEqual({
      id: 'galaxy-cluster-coma',
      names: ['Coma Cluster', 'A1656'],
      class: 'primary',
      chip: 'Galaxy cluster',
      description: 'The nearest rich cluster.',
      thumbnailUrl: '/images/structures/galaxy-cluster-coma.webp',
    });
  });

  it('a bulk cluster named by its Abell number is a catalog row with one name and no shot', () => {
    const bulk = toStructureSearchEntry({ ...cluster, name: 'A1656', featured: false });
    expect(bulk.names).toEqual(['A1656']);
    expect(bulk.class).toBe('catalog');
    expect(bulk.thumbnailUrl).toBeUndefined();
  });

  it('a non-cluster has only its name', () => {
    expect(toStructureSearchEntry(supercluster).names).toEqual(['Shapley Supercluster']);
  });
});
