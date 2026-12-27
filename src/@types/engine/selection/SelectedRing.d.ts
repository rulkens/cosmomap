import type { SelectionHalo } from './SelectionHalo';

/** The selected subject's ring as this frame draws it. */
export type SelectedRing = {
  /** The subject's position this frame (a body's live one, not its pick snapshot). */
  readonly worldPos: SelectionHalo['worldPos'];
  readonly slab: SelectionHalo['slab'];
  /** Outer edge of the ring's ink, device px; the selected label's leader ends here. */
  readonly ringRadiusPx: number;
  /** Visible stroke width, device px. */
  readonly strokePx: number;
  /** The subject's own on-screen radius, for the ring passes' `overflowFade`. */
  readonly apparentRadiusPx: number;
};
