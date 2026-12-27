import type { GalaxyCurve } from '../../../../../../@types/galaxy/GalaxyCurve';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { normalDraw } from '../../../../field/drawnArms/utils/normalDraw';
import { appendCurve } from '../arms/appendCurve';
import { branchSpur } from './branchSpur';
import { featherSpur } from './featherSpur';
import { nodeOfArms } from './nodeOfArms';
import { runOf } from '../arms/runOf';
import { spiralCurve } from '../arms/spiralCurve';
import { uniformBetween } from '../arms/uniformBetween';

/**
 * Adds to `curves`, a spiral's main arms, what branches off them and lies between them. It draws
 * on the caller's stream, after the arms' own draws: a new order would change every seed.
 */
export function inventSpurs({
  curves,
  kind,
  pitch,
  hand,
  random,
}: {
  curves: GalaxyCurve[];
  kind: 'grand' | 'multi' | 'flocculent';
  /** The galaxy's, degrees. */
  pitch: number;
  hand: number;
  random: () => number;
}): void {
  const {
    contrast,
    widthSpread,
    length: lengths,
    feathers,
    flocculent,
    secondaryContrast,
    pieceStart,
    piecePitch,
    end,
  } = INVENTED_ARMS;
  const between = (least: number, most: number) => uniformBetween(random, least, most);
  const spread = (by: number) => Math.exp(by * normalDraw(random));
  /** A loose piece, placed and pitched as the traced ones scatter. */
  const piece = (width: number, long: number) =>
    spiralCurve({
      random,
      radius: between(pieceStart.least, pieceStart.most),
      angle: between(0, 2 * Math.PI),
      pitch: pitch * piecePitch.over * spread(piecePitch.spread),
      hand,
      width,
      contrast: 1,
      end: end.most,
      length: long,
    });

  const mains = curves.slice();
  if (kind === 'flocculent') {
    const pieces = Math.round(between(...flocculent.pieces));
    for (let i = 0; i < pieces; i++) {
      appendCurve(curves, {
        kind: 'spur',
        parent: Math.floor(random() * mains.length),
        strength: contrast.segment * spread(0.7),
        draw: () => piece(spread(2 * widthSpread), between(lengths.least, lengths.most)),
      });
    }
    return;
  }

  const run = mains.reduce((sum, { nodes }) => sum + runOf(nodes), 0);
  /** How many, of a rate per R of main arm; galaxies differ by a factor of a few. */
  const many = (rate: number) => Math.round(rate * run * spread(0.45));

  const branches = many(INVENTED_ARMS.branches[kind]);
  for (let i = 0; i < branches; i++) {
    const at = nodeOfArms(random, mains, 0.18, 0.62);
    if (!at) break;
    // It leaves outwards and ahead; now and then one falls back inwards.
    const inwards = random() < 0.2;
    appendCurve(curves, {
      kind: 'spur',
      parent: at.parent,
      strength: contrast.branch * secondaryContrast[kind] * spread(0.3),
      draw: () => branchSpur({ random, node: at.node, pitch, hand, inwards }),
    });
  }

  const segments = many(INVENTED_ARMS.segments[kind]);
  for (let i = 0; i < segments; i++) {
    const strength = contrast.segment * secondaryContrast[kind] * spread(0.35);
    appendCurve(curves, {
      kind: 'spur',
      parent: Math.floor(random() * mains.length),
      strength,
      draw: () => piece(0.8 * spread(widthSpread), between(lengths.least, lengths.most)),
    });
  }

  const ticks = Math.round(between(-0.6, 1) * feathers.mostPerR[kind] * run);
  for (let i = 0; i < ticks; i++) {
    const at = nodeOfArms(random, mains, 0.2, 0.65);
    if (!at) break;
    appendCurve(curves, {
      kind: 'spur',
      parent: at.parent,
      strength: contrast.feather * spread(0.35),
      draw: () => featherSpur(random, at.node, hand),
    });
  }
}
