import { HUBBLE_TYPE } from '../../../../../src/layers/milkyWay/document/data/hubbleType.constants';
import type { Invention } from '../../../@types/link/Invention';
import { INVENTION_RANGES } from '../../data/inventionRanges.constants';
import { isPlainObject } from '../isPlainObject';
import { checkedLinkValues } from './checkedLinkValues';

/** The invention a link's `new` means, its drawn values held to their ranges; else an Error. */
export function checkedInvention(made: unknown): Invention {
  const { hubbleType, seed, draw, model, random } = isPlainObject(made) ? made : {};
  const { values, refused } = checkedLinkValues(draw ?? {}, INVENTION_RANGES, 'draw');
  const wrong = [
    ...(typeof hubbleType === 'string' && HUBBLE_TYPE.test(hubbleType) ? [] : ['type']),
    ...(Number.isFinite(seed) ? [] : ['seed']),
    ...(model === undefined || ['map', 'field', 'sprites'].includes(model as string)
      ? []
      : ['model']),
    ...refused,
  ];
  if (wrong.length > 0) throw new Error(`unreadable ${wrong.join(', ')}`);
  return {
    hubbleType,
    seed,
    draw: values,
    ...(model !== undefined && { model }),
    ...(random === true && { random }),
  } as Invention;
}
