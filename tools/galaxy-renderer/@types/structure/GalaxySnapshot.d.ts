import type { StructureSnapshot } from '../../../galaxy-editor/@types/StructureSnapshot';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';

/** What a command starts from, with the galaxy its drawing was read off. */
export type GalaxySnapshot = StructureSnapshot & { readonly galaxy: Galaxy };
