import type { FieldModelReply } from '../@types/FieldModelReply';
import { reuseEqualInput } from '../model/utils/reuseEqualInput';

/**
 * A model task's body around `graph`, with its state in this closure: the previous input (for
 * deep-equal reuse) and the last reply. A request whose `base` is that reply's `seq` gets only the
 * outputs that moved; any other `base` (a dropped reply, a first request) gets every output. The
 * reply is a copy: the pool transfers a result's buffers, which would otherwise detach the arrays
 * the graph still serves from its cache.
 */
export function createModelWorker<Input, Model extends object>(
  graph: (input: Input) => Model,
): (input: Input, base: number) => FieldModelReply<Model> {
  // A random base: a respawned worker restarts here, so a base minted by its predecessor cannot
  // match a seq of its own and is answered in full.
  const epoch = Math.floor(Math.random() * 2 ** 30);
  let previousInput: Input | null = null;
  let last: { readonly seq: number; readonly model: Model } | null = null;

  return (input, base) => {
    previousInput = reuseEqualInput(previousInput, input);
    const model = graph(previousInput);
    const since = last !== null && last.seq === base ? last.model : null;
    const changed = Object.fromEntries(
      (Object.keys(model) as (keyof Model)[])
        .filter((key) => since === null || since[key] !== model[key])
        .map((key) => [key, model[key]]),
    ) as Partial<Model>;
    const seq = (last?.seq ?? epoch) + 1;
    last = { seq, model };
    return { seq, changed: structuredClone(changed) };
  };
}
