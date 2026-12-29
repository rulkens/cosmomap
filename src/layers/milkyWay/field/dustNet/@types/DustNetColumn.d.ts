import type { MapDustInputs } from '../../mapModel/@types/MapDustInputs';

/** A finished build: which result pair of the renderer holds it, what the write pass needs of it. */
export type DustNetColumn = {
  readonly slot: 'a' | 'b';
  /** What it was built for: the last column stands until its successor lands, so it can be stale. */
  readonly request: MapDustInputs;
  /** Cells of the guide the write pass reads beside the column. */
  readonly az: number;
  readonly rings: number;
  readonly span: number;
  readonly ringStart: number;
  readonly ringStep: number;
};
