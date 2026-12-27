import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

/**
 * The sprite budget, alone in its own section rather than under SHAPE & SIZE:
 * the star bag is scheduled for deletion (`docs/research/milky-way/
 * goal-and-history.md`), and a section holding nothing else deletes with it.
 */
export const STAR_BUDGET_SLIDERS: GalaxySliderSpec[] = [
  {
    key: 'starCount',
    label: 'Star density',
    format: (v) => `${Math.round(v / 1000)}k`,
    displayed: { fromValue: (v) => v / 1000, toValue: (k) => k * 1000 },
  },
];
