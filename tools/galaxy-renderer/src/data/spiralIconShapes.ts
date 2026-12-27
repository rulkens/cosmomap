/**
 * The spirals' icons, in units of the 24 box. `core`: the filled centre's radius. `start`: where
 * the arms leave, a barred type's half bar. `turns`: how far each arm winds before the rim,
 * so more turns is a tighter pitch.
 */
export const SPIRAL_ICON_SHAPES = {
  Sa: { core: 3.5, start: 3.5, turns: 1.25 },
  Sb: { core: 2.8, start: 2.8, turns: 0.85 },
  Sc: { core: 1.7, start: 1.7, turns: 0.55 },
  SBa: { core: 2.8, start: 5.8, turns: 0.8 },
  SBb: { core: 2.4, start: 5.8, turns: 0.55 },
  SBc: { core: 1.9, start: 5.8, turns: 0.38 },
} as const;
