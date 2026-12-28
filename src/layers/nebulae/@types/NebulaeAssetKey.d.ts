import type { NebulaId } from './NebulaId';

/** The asset rows this Layer authors: the pyramid, by its source row id, and the march's jitter mask. */
export type NebulaeAssetKey = NebulaId | 'nebula-jitter-mask';
