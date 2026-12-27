import { mulberry32 } from '../../../../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyCurve } from '../../../../../../@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { normalDraw } from '../../../../field/drawnArms/utils/normalDraw';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import type { ShapeGroup } from '../../../@types/ShapeGroup';
import { appendCurve } from './appendCurve';
import { inventSpurs } from '../spurs/inventSpurs';
import { spiralCurve } from './spiralCurve';
import { uniformBetween } from './uniformBetween';

/**
 * A new set of arms for every seed: a grand design, a multi-armed or a flocculent spiral, its main
 * arms first, then what branches off them and lies between them. No curve crosses another.
 */
export function inventArms({
  seed,
  stage,
  bar,
  armCount,
  pitch: asked,
}: {
  seed: number;
  /** Hubble stage T: Sa 1, Sb 3, Sc 5, Sd 7. */
  stage: number;
  /** The bar whose ends the two first arms start at; `angle` radians, `length` half, in R. */
  bar: { readonly angle: number; readonly length: number } | null;
  armCount?: number;
  /** Degrees. */
  pitch?: number;
}): GalaxyCurve[] {
  const {
    classes,
    multiCounts,
    pitchSpread,
    start,
    barStart,
    end,
    phaseJitter,
    contrast,
    grandContrast,
    widthSpread,
    flocculent,
    mostPitch,
    weaker,
    mainWidth,
  } = INVENTED_ARMS;
  const random = mulberry32(seed ^ 0x41524d53); // "ARMS"
  const between = (least: number, most: number) => uniformBetween(random, least, most);
  const spread = (by: number) => Math.exp(by * normalDraw(random));
  const hand = random() < 0.5 ? -1 : 1;
  const group = stage <= 2 ? 'Sa' : stage <= 4 ? 'Sb' : stage <= 5.5 ? 'Sc' : 'Sd';
  const pitch = asked ?? INVENTED_ARMS.pitch[group] * spread(pitchSpread.galaxy);

  const shares = classes[group][bar ? 'barred' : 'unbarred'];
  const roll = random();
  const kind =
    armCount !== undefined
      ? armCount === 2
        ? 'grand'
        : 'multi'
      : roll < shares.grand
        ? 'grand'
        : roll < shares.grand + shares.multi
          ? 'multi'
          : 'flocculent';

  // Its own stream: how bold the arms are does not move them.
  const mainContrast =
    kind === 'grand'
      ? uniformBetween(mulberry32(seed ^ 0x434f4e54), grandContrast.least, grandContrast.most)
      : contrast[kind];

  const mainPitch = () => Math.min(mostPitch, pitch * spread(pitchSpread.arm));

  const curves: GalaxyCurve[] = [];
  const addArm = (strength: number, draw: () => GalaxyCurveNode[]) =>
    appendCurve(curves, {
      kind: 'arm',
      parent: null,
      strength,
      draw,
      main: kind !== 'flocculent',
    });

  const inner = () =>
    bar ? bar.length * between(barStart.least, barStart.most) : between(start.least, start.most);
  const phase = bar ? bar.angle : between(0, 2 * Math.PI);
  const mains =
    kind === 'flocculent'
      ? Math.round(between(...flocculent.arms))
      : (armCount ??
        (kind === 'grand' ? 2 : multiCounts[Math.floor(random() * multiCounts.length)]!));
  // The first two start about level: opposite at their starts is then opposite further out.
  const level = inner();
  for (let k = 0; k < mains; k++) {
    // One arm leads; the others are weaker by their own draws.
    const [least, most] = k > 1 ? weaker.later : kind === 'grand' ? weaker.pair : weaker.second;
    const share = k === 0 ? 1 : between(least!, most!);
    if (kind === 'flocculent') {
      addArm(mainContrast * share, () =>
        spiralCurve({
          random,
          radius: between(0.1, 0.5),
          angle: phase + (2 * Math.PI * k) / mains + between(-0.5, 0.5),
          pitch: pitch * spread(pitchSpread.arm),
          hand,
          width: spread(widthSpread),
          contrast: 1,
          end: end.most,
          length: between(...flocculent.armLength),
        }),
      );
      continue;
    }
    // The first two stand opposite; any more stand between them.
    const late = k >= 2;
    const around = late ? phase + (Math.PI * (2 * k - 3)) / Math.max(2, mains - 2) : phase;
    const half = late ? 0 : Math.PI * k;
    addArm(mainContrast * share, () => {
      // A bar near the disc's size still has arms off its ends.
      const radius = Math.min(0.7, late ? inner() : level * between(0.92, 1.08));
      return spiralCurve({
        random,
        radius,
        angle: around + half + phaseJitter * normalDraw(random),
        pitch: mainPitch(),
        hand,
        width: mainWidth[kind] * spread(widthSpread),
        contrast: 1,
        end: Math.max(between(end.least, end.most), Math.min(0.92, radius + 0.2)),
      });
    });
  }

  inventSpurs({ curves, kind, pitch, hand, random });
  return curves;
}
