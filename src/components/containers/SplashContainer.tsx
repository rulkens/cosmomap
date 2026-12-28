/**
 * SplashContainer — store boundary for the splash overlay.
 *
 * Owns the splash's whole state surface (visibility gate, readiness, error
 * mapping via `useSplash`; load progress from the engine
 * slice) so that splash state changes re-render only this subtree, not the whole
 * App. The presentational `Splash` imports nothing from `store/` or `state/`.
 *
 * The Tour CTA dismisses the splash and launches the grand tour. Dismiss first
 * so the HUD-hide (derived from `tour.active`) starts from a clean base.
 *
 * Renders nothing when the splash is not visible — App mounts this
 * unconditionally and the container gates on its own `splashVisible`.
 */

import { useCallback } from 'react';
import type { ReactNode } from 'react';
import Splash from '../Splash/Splash';
import { useSplash } from '../../hooks/useSplash';
import { useWelcomeSpin } from '../../hooks/useWelcomeSpin';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectLoadProgress } from '../../state/engine/selectors';
import { viewCoverSet } from '../../state/viewCover/viewCoverSlice';
import type { ViewCover } from '../../@types/layout/ViewCover';
import { startTour } from '../../state/tour/tourActions';
import { selectAboutOpen } from '../../state/ui/selectors';
import { setAboutOpen } from '../../state/ui/uiSlice';

function SplashContainer(): ReactNode {
  const splash = useSplash();
  const loadProgress = useAppSelector(selectLoadProgress);
  const dispatch = useAppDispatch();
  useWelcomeSpin(splash.splashVisible && splash.error === null);

  const onCover = useCallback(
    (cover: ViewCover | null) => dispatch(viewCoverSet({ id: 'welcome', cover })),
    [dispatch],
  );

  const aboutOpen = useAppSelector(selectAboutOpen);
  const onReadMore = useCallback(() => dispatch(setAboutOpen(true)), [dispatch]);

  const onTour = useCallback(() => {
    splash.dismissExplore();
    dispatch(startTour('grandTour'));
  }, [splash, dispatch]);

  if (!splash.splashVisible) return null;

  return (
    <Splash
      blocked={splash.blocked}
      loadProgress={loadProgress}
      error={splash.error}
      onExplore={splash.dismissExplore}
      onTour={onTour}
      onReload={() => window.location.reload()}
      onCover={onCover}
      onReadMore={onReadMore}
      covered={aboutOpen}
    />
  );
}

export default SplashContainer;
