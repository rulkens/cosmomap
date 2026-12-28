import type { APP_SOURCE_REGISTRY } from '../../../compositions/appSources';

type AnyEntry = (typeof APP_SOURCE_REGISTRY)[keyof typeof APP_SOURCE_REGISTRY];

/** The structure categories of the `milkyWay` scale: one settings cluster and one layer row. */
export type MilkyWayStructureId = Extract<
  AnyEntry,
  { readonly type: 'structure'; readonly scale: 'milkyWay' }
>['id'];
