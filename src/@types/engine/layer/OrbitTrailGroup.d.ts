import type { ShowKey } from '../../animation/ShowKey';
import type { OrbitalElements } from '../../scene/OrbitalElements';
import type { SceneBodyId } from '../../scene/SceneBodyId';

export type OrbitTrailGroup = {
  /** The show entry whose value fades this group's trails. */
  readonly show: ShowKey;
  readonly rows: readonly OrbitalElements[];
  /** The packed pick id each row's trail stamps: its body's own, so a trail picks what its body does. */
  readonly pickIds: ReadonlyMap<SceneBodyId, number>;
  /** Rows, by id, that draw only while their body is selected or focused. */
  readonly selectedOnly?: readonly SceneBodyId[];
};
