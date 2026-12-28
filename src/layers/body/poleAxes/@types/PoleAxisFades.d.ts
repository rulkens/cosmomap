import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';

/** How far each body's axis has faded in, 0 to 1; a body not in it shows none. */
export type PoleAxisFades = ReadonlyMap<SceneBodyId, number>;
