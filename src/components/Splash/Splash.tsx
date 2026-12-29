/**
 * Splash — the welcome screen: the logo, what CosmoMap is, and two buttons,
 * "Start exploring" and "Take the tour".
 *
 * Presentational. All state lives in `useSplash`; this component takes
 * rendered state + handlers as props.
 *
 * Failure modes — all three render the same error box + Reload (no CTAs),
 * copy keyed by `SplashError['kind']` via `ERROR_COPY`. A browser without
 * `navigator.gpu` never gets here (main.tsx).
 */

import type { ReactNode } from 'react';
import SplashProgress from './SplashProgress/SplashProgress';
import SceneText from '../SceneText/SceneText';
import LogoLink from '../LogoLink/LogoLink';
import ActionPill from '../common/ActionPill/ActionPill';
import RocketIcon from '../icons/RocketIcon/RocketIcon';
import TourIcon from '../icons/TourIcon/TourIcon';
import { BODY_DATA_ID, BODY_ID, DESCRIBED_BY, ERROR_COPY, TITLE_ID } from './Splash.constants';
import type { SplashError } from '../../@types/splash/SplashError';
import type { LoadProgressState } from '../../@types/loading/LoadProgressState';
import type { ViewCover } from '../../@types/layout/ViewCover';
import styles from './Splash.module.css';

export type SplashProps = {
  readonly blocked: boolean;
  readonly loadProgress?: LoadProgressState | null;
  readonly error: SplashError | null;
  readonly onExplore: () => void;
  readonly onTour: () => void;
  readonly onReload: () => void;
  readonly onReadMore: () => void;
  /** About stands in front. */
  readonly covered: boolean;
  readonly onCover: (cover: ViewCover | null) => void;
};

// Before the first download is in flight the engine is still starting: an
// unknown total keeps the hairline sweeping, carrying on from index.html's
// boot shell instead of leaving the disabled CTAs unexplained.
const ENGINE_STARTING: LoadProgressState = { loadedBytes: 0, totalBytes: 0, inFlightCount: 0 };

function Splash({
  blocked,
  loadProgress,
  error,
  onExplore,
  onTour,
  onReload,
  onReadMore,
  covered,
  onCover,
}: SplashProps): ReactNode {
  const hardError = error !== null;

  return (
    <SceneText
      labelledBy={TITLE_ID}
      describedBy={DESCRIBED_BY}
      onDismiss={onExplore}
      onCover={onCover}
      covered={covered}
      className={styles.column}
    >
      <LogoLink className={styles.logo} />
      <h1 id={TITLE_ID} className={styles.title}>
        Welcome
        <br />
        to the universe
      </h1>
      <p id={BODY_ID} className={styles.body}>
        <span className={styles.hello}>Hey traveler 👋</span>
        Explore Earth, the Solar System, the Milky Way and the galaxies beyond, in 3D.
      </p>
      <p id={BODY_DATA_ID} className={styles.body}>
        Everything you see here is based on real astronomical data, and the code is open source on{' '}
        <a
          className={styles.link}
          href="https://github.com/rulkens/cosmomap"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        .
      </p>

      {error ? (
        <div className={styles.error} role="alert">
          {ERROR_COPY[error.kind]}
        </div>
      ) : null}

      <p className={styles.credits}>
        CosmoMap aims to accurately represent data from galaxy surveys, star catalogues, satellites
        and more.{' '}
        <button type="button" className={styles.readMore} onClick={onReadMore}>
          Read more
        </button>
      </p>

      {/* Last, so on a phone it is the row under the text; a desktop lifts it under Earth. */}
      <div className={styles.buttons}>
        {hardError ? (
          <ActionPill size="large" label="Reload" onClick={onReload} data-splash-primary />
        ) : (
          <>
            <ActionPill
              size="large"
              icon={<RocketIcon size={20} />}
              label="Start exploring"
              onClick={onExplore}
              disabled={blocked}
              data-splash-primary
            />
            <ActionPill
              size="large"
              icon={<TourIcon size={20} />}
              label="Take the tour"
              onClick={onTour}
              disabled={blocked}
            />
          </>
        )}
      </div>

      {!hardError ? (
        <SplashProgress
          progress={loadProgress ?? (blocked ? ENGINE_STARTING : null)}
          buttonRow={blocked ? 'waiting' : 'filled'}
        />
      ) : null}
    </SceneText>
  );
}

export default Splash;
