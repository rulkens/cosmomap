import type { CentrePartName } from '../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';

/** What the keys act on. */
export type StructurePick =
  | { readonly type: 'curve'; readonly id: string; readonly node: number | null }
  | { readonly type: 'outline'; readonly part: CentrePartName };
