import type { SplatTargetId } from './SplatTargetId';

/** The field targets the app allocates (`APP_FIELD_TARGET_IDS`): all but the tool-only `extras`. */
export type AppSplatTargetId = Exclude<SplatTargetId, 'extras'>;
