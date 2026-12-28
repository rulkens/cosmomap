import type { BuildStage } from '../@types/BuildStage';
import type { BuildLedger } from '../@types/BuildLedger';
import { sameKey } from './sameKey';

function tokenOf<Name extends string>(ledger: BuildLedger<Name>, name: Name): object {
  let token = ledger.tokens.get(name);
  if (token === undefined) ledger.tokens.set(name, (token = {}));
  return token;
}

/**
 * A dependency with no recorded key has not completed (never ran, or is pending), so this row
 * waits; an unwanted dependency never records and never blocks.
 */
function waitsOnUnrecorded<Context, Name extends string, Rebuilt extends object>(
  stages: readonly BuildStage<Context, Name, Rebuilt>[],
  ledger: BuildLedger<Name>,
  ctx: Context,
  stage: BuildStage<Context, Name, Rebuilt>,
): boolean {
  return stage.after.some(
    (dep) =>
      !ledger.keys.has(dep) && stages.find((row) => row.name === dep)?.wanted?.(ctx) !== false,
  );
}

/**
 * Runs every row of `phase` in table order: each is wanted and its effective key (its
 * after-edges' tokens, then its own key) moved. A row records into an encoder of its own,
 * submitted before the next row's `key()` is read, so a same-pass downstream row sees the bump.
 * The key and token are recorded only after the row returns: a throw leaves the row owing its
 * work and its downstream unmoved; so does a 'pending' return, which is the row saying its work
 * spans frames.
 */
export function runStages<
  Context extends { readonly device: GPUDevice },
  Name extends string,
  Rebuilt extends object,
>(
  stages: readonly BuildStage<Context, Name, Rebuilt>[],
  ledger: BuildLedger<Name>,
  ctx: Context,
  phase: BuildStage<Context, Name, Rebuilt>['phase'],
): Partial<Rebuilt> {
  let rebuilt: Partial<Rebuilt> = {};
  for (const stage of stages) {
    if (stage.phase !== phase || stage.wanted?.(ctx) === false) continue;
    if (waitsOnUnrecorded(stages, ledger, ctx, stage)) continue;
    const key = [...stage.after.map((dep) => tokenOf(ledger, dep)), ...stage.key(ctx)];
    const last = ledger.keys.get(stage.name);
    if (last !== undefined && sameKey(last, key)) continue;

    const encoder = ctx.device.createCommandEncoder({ label: `galaxy:stage:${stage.name}` });
    const result = stage.run(ctx, encoder, key);
    ctx.device.queue.submit([encoder.finish()]);
    if (result === 'pending') {
      ledger.keys.delete(stage.name);
      continue;
    }
    ledger.keys.set(stage.name, key);
    ledger.tokens.set(stage.name, {});
    if (result) rebuilt = { ...rebuilt, ...result };
  }
  return rebuilt;
}
