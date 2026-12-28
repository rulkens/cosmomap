import type { APP_SOURCE_REGISTRY } from '../../../compositions/appSources';

type AnyEntry = (typeof APP_SOURCE_REGISTRY)[keyof typeof APP_SOURCE_REGISTRY];

/** The structure categories of the `cosmic` scale: one settings cluster and one layer row. */
export type CosmicStructureId = Extract<
  AnyEntry,
  { readonly type: 'structure'; readonly scale: 'cosmic' }
>['id'];
