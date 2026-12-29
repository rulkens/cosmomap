import type { RootState } from '../../../store/types';
import { selectTakeoverSource } from '../../takeover/selectors';
import { selectSkyEntry } from './selectSkyEntry';
import { selectSkyView } from './selectSkyView';

/**
 * Whether the welcome gesture hint has to stay away: "Look up from here" or the sky HUD has its
 * spot, or a takeover has the screen (a link can open an exhibit straight off the welcome screen).
 */
export const selectHintSpotTaken = (state: RootState): boolean =>
  selectSkyEntry(state) !== null ||
  selectSkyView(state) !== null ||
  selectTakeoverSource(state) !== null;
