import type { FieldRebuilt } from '../../field/stages/@types/FieldRebuilt';
import type { FieldStageContext } from '../../field/stages/@types/FieldStageContext';
import type { GalaxyFieldStageName } from '../../field/stages/@types/GalaxyFieldStageName';

/** One row of the field's effect table. The runner owns the encoder and the submit; a row only records into it. */
export type FieldStage<Context = FieldStageContext, Name extends string = GalaxyFieldStageName> = {
  readonly name: Name;
  readonly phase: 'sync' | 'step';
  /**
   * Rows this one runs AFTER: the schedule's proof and its re-run edge, since their tokens are
   * prepended to this row's own key. Each must appear earlier in the table.
   */
  readonly after: readonly Name[];
  /** Consumer liveness: false skips the row without recording its key, so it runs the moment a consumer appears. */
  readonly wanted?: (ctx: Context) => boolean;
  /** The row's own inputs, element-wise `Object.is`. */
  readonly key: (ctx: Context) => readonly unknown[];
  /**
   * `key` is the effective key this run was woken for. Returning 'pending' means the work spans
   * frames: nothing is recorded, so the row runs again next frame and its downstream waits.
   */
  readonly run: (
    ctx: Context,
    encoder: GPUCommandEncoder,
    key: readonly unknown[],
  ) => FieldRebuilt | 'pending' | void;
};
