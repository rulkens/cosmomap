import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';

/** The type of the value a `GalaxyValueName` names. */
export type GalaxyValueOf<N extends GalaxyValueName> = N extends `${infer Part}.${infer Key}`
  ? Part extends keyof Galaxy
    ? Key extends keyof Galaxy[Part]
      ? Galaxy[Part][Key]
      : never
    : never
  : N extends keyof Galaxy
    ? Galaxy[N]
    : never;
