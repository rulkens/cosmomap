import type { DiscMark } from './DiscMark';

/** What a drag holds of the picked curve or an outline. */
export type StructureGrab =
  | { readonly type: 'node'; readonly node: number }
  | {
      readonly type: 'width';
      readonly node: number;
      /** How much farther from the point the held square sits than half the width. */
      readonly slack: number;
    }
  | { readonly type: 'outline'; readonly part: 'bar' | 'bulge'; readonly handle: 'a' | 'b' }
  /** The whole arm, taken at `from`. */
  | { readonly type: 'arm'; readonly from: DiscMark };
