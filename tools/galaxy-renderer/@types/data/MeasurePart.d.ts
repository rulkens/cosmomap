import type { ReactNode } from 'react';
import type { MeasureRow } from './MeasureRow';

/** One named run of a measure group's rows, where the group holds two kinds of thing. */
export type MeasurePart = {
  readonly title: string;
  /** Absent where the group's own icon already stands for it. */
  readonly icon?: ReactNode;
  readonly rows: readonly MeasureRow[];
};
