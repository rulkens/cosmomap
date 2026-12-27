import type { StructureState } from '../../@types/state/StructureState';

export const DEFAULT_STRUCTURE_STATE: StructureState = {
  editing: {
    pick: null,
    tool: 'select',
    draft: [],
    draftParent: null,
    hover: null,
    scrolled: null,
  },
  strokeFrom: null,
  heldCentre: null,
  tilted: false,
};
