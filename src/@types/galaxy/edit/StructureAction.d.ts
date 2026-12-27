import type { ComponentType } from 'react';
import type { IconProps } from '../../../../packages/shared/src/components/Icon/Icon';
import type { StructureCommand } from './StructureCommand';
import type { StructureEnv } from './StructureEnv';
import type { StructureRequest } from './StructureRequest';

/** One thing the editor does: the toolbar, the keys and the key help all read these. */
export type StructureAction = {
  readonly id: string;
  /** `KeyboardEvent.key`, lower case; `mod+` and `shift+` prefixes. */
  readonly keys: readonly string[];
  readonly label: string;
  /** What the toolbar button does and needs, where `label` says too little. */
  readonly tip?: string;
  /** With an icon it is on the toolbar; without, keys and help only. */
  readonly icon?: ComponentType<Pick<IconProps, 'size'>>;
  readonly enabled: (env: StructureEnv) => boolean;
  /** Left off the toolbar, keys and help where false. */
  readonly shown?: (env: StructureEnv) => boolean;
  readonly pressed?: (env: StructureEnv) => boolean;
  readonly run: (env: StructureEnv) => StructureCommand | StructureRequest | null;
};
