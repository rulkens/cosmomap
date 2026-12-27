import type { NEBULA_SOURCE_ROWS } from '../sources/nebulaSourceRows';

/** The nebulae, by source row id: the region host's key and the pyramid's asset row key. */
export type NebulaId = (typeof NEBULA_SOURCE_ROWS)[number]['id'];
