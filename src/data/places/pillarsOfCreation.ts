/**
 * PILLARS_OF_CREATION_ANCHOR — the Pillars as a PLACE, for the nebula volume's distance band.
 * The structure seed row is the only place the position is written: the bake reads it too.
 */

import structureSeed from '../../../data/seeds/structure_anchors.seed.json';
import { raDecDistToEqCart } from '../../../packages/shared/src/utils/math/raDecDistToEqCart';
import { findByIdOrThrow } from '../../utils/object/findByIdOrThrow';
import { lengthToMpc } from '../../utils/math/lengthToMpc';
import type { AnchorBody } from '../../@types/scene/AnchorBody';
import type { Length } from '../../@types/data/Length';
import type { PlaceId } from '../../@types/scene/PlaceId';

const row = findByIdOrThrow(structureSeed, 'pillars-of-creation', 'pillarsOfCreation');

export const PILLARS_OF_CREATION_ANCHOR: AnchorBody & { readonly id: PlaceId } = {
  id: 'pillars-of-creation',
  positionMpc: raDecDistToEqCart({
    raHours: row.raHours,
    decDeg: row.decDeg,
    // JSON widens the unit to `string`; `parseStructureSeed` validates it at build time.
    distMpc: lengthToMpc(row.distance as Length),
  }),
};
