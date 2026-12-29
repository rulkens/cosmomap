import type { FadeRamp } from '../../../../@types/animation/FadeRamp';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';

/** Each body's axis fade; a body not in it shows none. */
export type PoleAxisFades = ReadonlyMap<SceneBodyId, FadeRamp>;
