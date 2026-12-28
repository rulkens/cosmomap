import type { ComponentType } from 'react';
import type { ShowKey } from '../../animation/ShowKey';

/**
 * LayerRow — one layer as the panels list it (the `layerRow` slot): the show entry it switches,
 * its name, its icon and its settings. Core draws the header and the switch from the row, so no
 * Layer names an action or selector for them.
 */
export type LayerRow = {
  readonly toggle: ShowKey;
  /** The one place the row's human name is written. */
  readonly title: string;
  readonly Icon: ComponentType<{ readonly size: number }>;
  /** Its options, without a header; absent = nothing to set. */
  readonly Component?: ComponentType;
};
