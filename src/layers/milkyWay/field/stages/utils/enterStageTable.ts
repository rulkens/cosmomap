import type { FieldStage } from '../@types/FieldStage';
import type { FieldStageLedger } from '../@types/FieldStageLedger';

/**
 * Makes `stages` the ledger's table. Keys are recorded by row name and two tables share names, so
 * a change forgets them and every row of the new table runs; tokens stay.
 */
export function enterStageTable(ledger: FieldStageLedger, stages: readonly FieldStage[]): void {
  if (ledger.table === stages) return;
  ledger.keys.clear();
  ledger.table = stages;
}
