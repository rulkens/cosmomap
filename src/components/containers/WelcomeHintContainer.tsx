/**
 * WelcomeHintContainer — the gesture hint for someone who has just closed the welcome screen,
 * bottom centre. Not after a tour, which has already shown the view moving, and it yields the
 * spot to "Look up from here" and the sky HUD.
 */

import { memo, useState, type ReactNode } from 'react';
import cx from 'classnames';
import GestureHint from '../GestureHint/GestureHint';
import { useAppSelector } from '../../store/hooks';
import { selectSkyEntry } from '../../state/sky/selectors/selectSkyEntry';
import { selectSkyView } from '../../state/sky/selectors/selectSkyView';
import { selectTourActive } from '../../state/tour/selectors';
import { selectLearnedGestures, selectSplashVisible } from '../../state/ui/selectors';
import styles from './WelcomeHintContainer.module.css';

export type WelcomeHintContainerProps = {
  readonly phone: boolean;
};

function WelcomeHintContainer({ phone }: WelcomeHintContainerProps): ReactNode {
  const splashVisible = useAppSelector(selectSplashVisible);
  const tourActive = useAppSelector(selectTourActive);
  const learned = useAppSelector(selectLearnedGestures);
  const spotTaken = useAppSelector((s) => selectSkyEntry(s) !== null || selectSkyView(s) !== null);

  // This session's history, which only this hint reads, so it stays out of the ui slice.
  const [history, setHistory] = useState<'none' | 'welcomed' | 'toured'>('none');
  if (tourActive && history !== 'toured') setHistory('toured');
  else if (splashVisible && history === 'none') setHistory('welcomed');

  if (history !== 'welcomed' || splashVisible || spotTaken) return null;

  return (
    <GestureHint
      gestures={['look', 'zoom']}
      learned={learned}
      className={cx(styles.root, phone && styles.phone)}
    />
  );
}

export default memo(WelcomeHintContainer);
