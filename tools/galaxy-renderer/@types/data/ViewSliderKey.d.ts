import type { ViewState } from '../state/ViewState';

/** The picture's numbers that a slider sets; `tonemap` is a choice. */
export type ViewSliderKey = Exclude<
  { [K in keyof ViewState]: ViewState[K] extends number ? K : never }[keyof ViewState],
  'tonemap'
>;
