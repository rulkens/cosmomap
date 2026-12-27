import type { PaintDescription } from '../@types/PaintDescription';
import type { DrawnArmsRequest } from '../@types/DrawnArmsRequest';
import type { PaintTemplates } from '../@types/PaintTemplates';
import {
  DRAWN_ARMS_ALONG_LENGTH,
  DRAWN_ARMS_ALONG_SHARED,
  DRAWN_ARMS_ALONG_SPREAD,
  DRAWN_ARMS_ARM_COLOUR,
  DRAWN_ARMS_ARM_OLD,
  DRAWN_ARMS_ARM_RADII,
  DRAWN_ARMS_ARM_YOUNG,
  DRAWN_ARMS_DISC_END,
  DRAWN_ARMS_OLD_SCALE,
  DRAWN_ARMS_KNOT_STEP,
  DRAWN_ARMS_YOUNG_SCALE,
} from '../data/drawnArms.constants';
import { exponentialProfile } from './exponentialProfile';
import { keyedStream } from './keyedStream';
import { normalDraw } from '../../../../../utils/random/normalDraw';
import { stretchedProfile } from './stretchedProfile';
import { splineKnots } from './splineKnots';

const softplus = (x: number): number => (x > 20 ? x : Math.log1p(Math.exp(x)));

/** `ratios`, given at `DRAWN_ARMS_ARM_RADII`, at radius `r`; flat past both ends. */
function ringRatio(ratios: readonly number[], r: number): number {
  const at = DRAWN_ARMS_ARM_RADII;
  if (r <= at[0]) return ratios[0]!;
  const i = at.findIndex((radius) => radius >= r);
  if (i < 0) return ratios.at(-1)!;
  const part = (r - at[i - 1]!) / (at[i]! - at[i - 1]!);
  return ratios[i - 1]! + (ratios[i]! - ratios[i - 1]!) * part;
}

/**
 * Drawn curves as the painter's description, as CONTRACT.md says for a galaxy with no photo: an
 * exponential disc rippled as one fitted galaxy's, ending at `DRAWN_ARMS_DISC_END`; each arm as
 * strong as drawn and coming and going along it as measured arms do. The seed picks all of it, each arm from
 * its own id: dragging one arm leaves the others, and lengthening it leaves its inner knots.
 */
export function describeArms(
  { arms, seed, bar, radiusKpc, usualContrast, armOld }: DrawnArmsRequest,
  { wander, galaxies }: PaintTemplates,
): PaintDescription {
  const streamOf = (key: string) => keyedStream(seed, key);
  const pick = <T>(list: readonly T[], random: () => number): T =>
    list[Math.floor(random() * list.length)]!;
  const template = pick(Object.values(galaxies), streamOf('template'));
  const [end = DRAWN_ARMS_DISC_END, ...shape] = template.end;
  const alongMemory = Math.exp(-DRAWN_ARMS_KNOT_STEP / DRAWN_ARMS_ALONG_LENGTH);
  const oldRatios = armOld === null ? DRAWN_ARMS_ARM_OLD : DRAWN_ARMS_ARM_RADII.map(() => armOld);
  const profile = (values: readonly number[]) =>
    stretchedProfile(values, end / DRAWN_ARMS_DISC_END);

  return {
    arms: arms.flatMap(({ id, kind, nodes }) => {
      const knots = splineKnots(nodes);
      if (!knots) return [];
      const { a, u, w, c } = knots;
      const lent = pick(template.arms, streamOf(id));
      /** A unit normal that wanders along the knots, keeping `memory` of the last. */
      const drifting = (stream: string, memory: number): number[] => {
        const random = streamOf(stream);
        let drift = 0;
        return a.map((_, i) => {
          const fresh = normalDraw(random);
          drift = i === 0 ? fresh : memory * drift + Math.sqrt(1 - memory ** 2) * fresh;
          return drift;
        });
      };
      const wandering = (name: keyof typeof wander): number[] => {
        const { spread, memory } = wander[name];
        return drifting(`${id} ${name}`, memory).map((drift) => lent[name] + spread * drift);
      };
      // How an arm's light comes and goes along it: lognormal of mean 1, young, old and dust
      // mostly together.
      const together = drifting(`${id} along`, alongMemory);
      const along = (name: string): number[] => {
        const own = drifting(`${id} ${name} along`, alongMemory);
        return together.map((shared, i) => {
          const mixed =
            Math.sqrt(DRAWN_ARMS_ALONG_SHARED) * shared +
            Math.sqrt(1 - DRAWN_ARMS_ALONG_SHARED) * own[i]!;
          return Math.exp(DRAWN_ARMS_ALONG_SPREAD * mixed - DRAWN_ARMS_ALONG_SPREAD ** 2 / 2);
        });
      };
      const inverse = (light: number): number =>
        Math.log(Math.expm1(Math.min(15, Math.max(1e-3, light)))) / 2;
      // The drawn contrast scales the measured ratio.
      const strength = (name: 'ay' | 'ao', ratios: readonly number[]): number[] =>
        along(name).map((factor, i) => {
          const contrast = Math.min(4, Math.max(0, c[i]! / usualContrast));
          return inverse((ringRatio(ratios, Math.exp(u[i]!)) - 1) * contrast * factor);
        });
      return {
        main: kind === 'arm',
        a,
        u,
        lw: w.map((width) => Math.log(Math.min(0.25, Math.max(0.008, width)))),
        dw: wandering('dw'),
        ay: strength('ay', DRAWN_ARMS_ARM_YOUNG),
        ao: strength('ao', oldRatios),
        ad: along('ad').map((factor) => inverse(softplus(2 * lent.ad) * factor)),
        off: wandering('off'),
      };
    }),
    py: exponentialProfile(profile(template.py), DRAWN_ARMS_YOUNG_SCALE),
    po: exponentialProfile(profile(template.po), DRAWN_ARMS_OLD_SCALE),
    pd: profile(template.pd),
    kc: DRAWN_ARMS_ARM_COLOUR,
    lop: template.lop.flat(2).map((value) => value / 2),
    end: [DRAWN_ARMS_DISC_END, ...shape],
    ...(bar && {
      bar: {
        angle: bar.angle,
        length: Math.min(0.75, Math.max(0.06, bar.length)),
        ratio: Math.min(0.8, Math.max(0.15, bar.ratio)),
      },
    }),
  };
}
