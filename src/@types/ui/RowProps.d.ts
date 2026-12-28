import type { ComponentType, ReactNode } from 'react';

/** One row of a layer list, drawn by the desktop rail or the phone sheet. */
export type RowProps = {
  readonly name: string;
  readonly Icon: ComponentType<{ readonly size: number }>;
  /** A switch: lit or not. */
  readonly on?: boolean;
  /** Absent: the row's own button opens the panel. */
  readonly onClick?: () => void;
  /** The row's options. */
  readonly panel?: ReactNode;
};
