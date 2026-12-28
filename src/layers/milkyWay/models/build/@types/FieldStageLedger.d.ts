import type { GalaxyFieldStageName } from '../../field/stages/@types/GalaxyFieldStageName';

/**
 * What the stage table remembers between frames: each row's last-run key and a token that is
 * replaced whenever the row runs, which is how a downstream row sees its upstream move.
 */
export type FieldStageLedger<Name extends string = GalaxyFieldStageName> = {
  readonly keys: Map<Name, readonly unknown[]>;
  readonly tokens: Map<Name, object>;
};
