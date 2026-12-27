import type { GalaxyStructureNode } from './GalaxyStructureNode';

/** An arm, spur, filament or bar lane as consumers read it. The curve is the gas crest. */
export type GalaxyStructureCurve = {
  readonly kind: 'arm' | 'spur' | 'filament' | 'barLane';
  /** Index of the curve this one branches from (node 0 lies on it), or null. */
  readonly parent: number | null;
  /** Scale of the `gas` lane: `gas / significance` is the envelope stars follow. */
  readonly significance: number;
  /** An arm's share of the arm cloud's sprites, relative to the other arms. */
  readonly share: number;
  /** 0 = young gas, 1 = old stellar. */
  readonly age: number;
  readonly nodes: readonly GalaxyStructureNode[];
};
