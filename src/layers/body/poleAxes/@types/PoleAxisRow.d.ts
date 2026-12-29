import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';

/** A body that gets a pole axis: it orbits and has a measured pole. */
export type PoleAxisRow = {
  readonly id: SceneBodyId;
  readonly radiusM: number; // datum
  readonly color: Vec3;
  /** Inner and outer ring radius in axis half-lengths; `[0, 0]` for no ring. */
  readonly ringRadii: Vec2;
};
