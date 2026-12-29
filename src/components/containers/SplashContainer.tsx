import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import Splash from '../Splash/Splash';
import { useSplash } from '../../hooks/useSplash';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectLoadProgress } from '../../state/engine/selectors';
import { viewCoverSet } from '../../state/viewCover/viewCoverSlice';
import type { ViewCover } from '../../@types/layout/ViewCover';
import { startTour } from '../../state/tour/tourActions';
import { selectAboutOpen } from '../../state/ui/selectors';
import { setAboutOpen } from '../../state/ui/uiSlice';

/**
 * Store boundary for the welcome screen, so its state changes re-render only this subtree; renders
 * nothing while it is not up. The tour button dismisses first, so the HUD-hide the tour derives
 * starts from a clean base.
 */
function SplashContainer(): ReactNode {
  const splash = useSplash();
  const loadProgress = useAppSelector(selectLoadProgress);
  const dispatch = useAppDispatch();

  const onCover = useCallback(
    (cover: ViewCover | null) => dispatch(viewCoverSet({ id: 'welcome', cover })),
    [dispatch],
  );

  const aboutOpen = useAppSelector(selectAboutOpen);
  const onReadMore = useCallback(() => dispatch(setAboutOpen(true)), [dispatch]);

  const onTour = useCallback(() => {
    splash.dismiss();
    dispatch(startTour('grandTour'));
  }, [splash, dispatch]);

  if (!splash.splashVisible) return null;

  return (
    <Splash
      blocked={splash.blocked}
      loadProgress={loadProgress}
      error={splash.error}
      onExplore={splash.dismiss}
      onTour={onTour}
      onReload={() => window.location.reload()}
      onCover={onCover}
      onReadMore={onReadMore}
      covered={aboutOpen}
    />
  );
}

export default memo(SplashContainer);
