import { ALL_TONE_MAP_CURVES } from '../../../../src/data/toneMapCurve';
import type { LinkRule } from '../../@types/link/LinkRule';
import { DEBUG_VIEW_SLIDER_GROUPS } from './debugViewSliderGroups';
import { EXTRAS_COUNT_RANGE } from './extrasCountRange.constants';
import { FADE_ANCHORS } from './fadeAnchors.constants';
import { FADE_RANGES } from './fadeRanges.constants';
import { VIEW_RANGES } from './viewRanges.constants';

const rangesOf = (
  table: Readonly<Record<string, { readonly min: number; readonly max: number }>>,
) =>
  Object.fromEntries(
    Object.entries(table).map(([name, { min, max }]) => [name, [min, max]]),
  ) as Record<string, LinkRule>;

/** The rules of a link's bags that no galaxy bears on: `v` the picture, `d` the debug layers. */
export const PICTURE_LINK_RULES: Readonly<Record<'v' | 'd' | 'x', Record<string, LinkRule>>> = {
  v: {
    ...rangesOf(VIEW_RANGES),
    tonemap: { oneOf: ALL_TONE_MAP_CURVES },
    gammaEncode: 'boolean',
  },
  d: {
    ...rangesOf(
      Object.fromEntries(
        DEBUG_VIEW_SLIDER_GROUPS.flatMap((group) => group.sliders).map((s) => [s.key, s]),
      ),
    ),
    ...rangesOf(FADE_RANGES),
    fadeEnabled: 'boolean',
    fadeAnchor: { oneOf: FADE_ANCHORS },
  },
  x: {
    ...rangesOf({ count: EXTRAS_COUNT_RANGE }),
    enabled: 'boolean',
  },
};
