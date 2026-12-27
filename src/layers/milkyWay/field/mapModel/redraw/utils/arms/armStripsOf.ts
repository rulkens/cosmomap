import type { GalaxyArmCurve } from '../../../../../../../@types/galaxy/GalaxyArmCurve';
import type { ArmPath } from '../../@types/ArmPath';
import { armPathOf } from './armPathOf';
import { REDRAW_STRIP } from '../../data/redraw.constants';

/** The first point of `path` at least `arc` along. */
function indexAt(path: ArmPath, arc: number): number {
  let [low, high] = [0, path.length - 1];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (path[middle]!.arc < arc) low = middle + 1;
    else high = middle;
  }
  return low;
}

/**
 * Where a place on one of `arms` is copied from: along a measured arm (`stored`), as far along and as
 * far across. So a drawn arm of any shape gets an arm's lanes and clusters, unstretched;
 * an arm where it was measured gets its own.
 */
export function armStripsOf(stored: readonly GalaxyArmCurve[], arms: readonly GalaxyArmCurve[]) {
  const donors = new Map(stored.map(({ id, nodes }) => [id, armPathOf(nodes)]));
  const lengthOf = (path: ArmPath) => path.at(-1)?.arc ?? 0;
  const longest = [...donors.values()].sort((a, b) => lengthOf(b) - lengthOf(a))[0];
  const strips = arms.map((arm) => {
    const path = armPathOf(arm.nodes);
    const own = donors.get(arm.look ?? arm.id);
    // A spur's few hundred parsecs would be walked over and over along a long arm.
    const donor = own && lengthOf(own) > lengthOf(path) / 2 ? own : longest;
    const middle = path[path.length >> 1];
    // A knot no longer than it is wide is not an arm: walked back and forth it combs.
    if (!donor || !middle || lengthOf(path) < REDRAW_STRIP.least * middle.width) return null;
    const radius = Math.hypot(middle.x, middle.z);
    const off = ({ x, z }: ArmPath[number]) => Math.abs(Math.hypot(x, z) - radius);
    // Matched at its middle by radius, the two run on together by length.
    const level = donor.reduce((best, point) => (off(point) < off(best) ? point : best));
    return { path, donor, ahead: level.arc - middle.arc };
  });

  /** `arm` and `arc` as the field of `arms` gives them for the place; also its exact offset there. */
  return (arm: number, arc: number, x: number, z: number) => {
    const strip = strips[arm];
    if (!strip) return null;
    const { path, donor, ahead } = strip;
    // The field is coarse: the foot is stepped to from its sample, or the copy would break into steps.
    let near = path[indexAt(path, arc - 1e-6)]!;
    const alongFrom = () => (x - near.x) * near.forward[0] + (z - near.z) * near.forward[1];
    for (let step = 0; step < 3; step++) near = path[indexAt(path, near.arc + alongFrom())]!;
    const [nx, nz] = near.normal;
    const offset = ((x - near.x) * nx + (z - near.z) * nz) / near.width;
    const length = lengthOf(donor);
    // Past either end the donor is walked back.
    const on = near.arc + alongFrom() + ahead;
    const wrapped = ((on % (2 * length)) + 2 * length) % (2 * length);
    const walked = wrapped > length ? 2 * length - wrapped : wrapped;
    const index = indexAt(donor, walked);
    const point = donor[index]!;
    const past = walked - point.arc;
    // The same distance across, not the same share of the width: a widened arm is not smeared.
    const across = offset * near.width;
    return {
      x: point.x + point.forward[0] * past + point.normal[0] * across,
      z: point.z + point.forward[1] * past + point.normal[1] * across,
      offset,
      /** How far across the donor, in its own widths. */
      across: across / point.width,
    };
  };
}
