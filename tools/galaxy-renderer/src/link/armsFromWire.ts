import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../../src/@types/galaxy/GalaxyCurveNode';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { editGalaxy } from '../../../../src/layers/milkyWay/document/utils/editGalaxy';
import { asLinked } from './asLinked';
import { curvesToWire } from './curvesToWire';
import { isPlainObject } from './isPlainObject';
import { mergeWire } from './mergeWire';

/** `text` as points, as `linked` reads them. */
function nodesOf(
  text: unknown,
  linked: (node: GalaxyCurveNode) => GalaxyCurveNode,
): readonly GalaxyCurveNode[] {
  const values = typeof text === 'string' ? text.split(' ').map(Number) : [];
  if (values.length < 8 || values.length % 4 !== 0) throw new Error('a curve without its points');
  return Array.from({ length: values.length / 4 }, (_, i) => {
    const [angle, radius, width, contrast] = values.slice(4 * i, 4 * i + 4) as [
      number,
      number,
      number,
      number,
    ];
    return linked({ angle, radius, width, contrast });
  });
}

/** `own` with a link's changes to it laid over; a curve the link does not name is left as it is. */
function curvesFromWire(
  own: readonly GalaxyArmCurve[],
  sent: Readonly<Record<string, unknown>>,
  linked: (node: GalaxyCurveNode) => GalaxyCurveNode,
): readonly GalaxyArmCurve[] {
  if (Object.keys(sent).length === 0) return own;
  const merged = mergeWire(curvesToWire(own), sent) as Record<string, unknown>;
  return Object.entries(merged).map(([id, wire]) => {
    const held = own.find((curve) => curve.id === id);
    if (held && !(id in sent)) return held;
    const curve = isPlainObject(wire) ? wire : {};
    return {
      ...curve,
      id,
      // A `null` in a link deletes the key.
      parent: curve.parent ?? null,
      look: curve.look ?? null,
      nodes: nodesOf(curve.nodes, linked),
    } as GalaxyArmCurve;
  });
}

/**
 * `galaxy` with a link's `a` and `m` written onto it; see `armsToWire`. Throws on a curve with no
 * points; what else is wrong with one is the document parser's to say.
 */
export function armsFromWire(
  galaxy: Galaxy,
  a: Readonly<Record<string, unknown>>,
  m: Readonly<Record<string, unknown>>,
): Galaxy {
  const linked = asLinked([...galaxy.maps.curves, ...galaxy.arms]);
  const curves = curvesFromWire(galaxy.maps.curves, m, linked);
  const next = editGalaxy(galaxy, 'arms', curvesFromWire(galaxy.arms, a, linked));
  return curves === galaxy.maps.curves ? next : { ...next, maps: { ...next.maps, curves } };
}
