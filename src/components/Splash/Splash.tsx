import type { ReactNode } from 'react';
import SplashActions from './SplashActions/SplashActions';
import SplashFailure from './SplashFailure/SplashFailure';
import SplashProgress from '../common/SplashProgress/SplashProgress';
import SceneText from '../SceneText/SceneText';
import SceneLink from '../SceneText/SceneLink/SceneLink';
import LogoLink from '../LogoLink/LogoLink';
import { REPO_URL } from '../../../packages/shared/src/data/siteUrls.constants';
import { BODY_DATA_ID, BODY_ID, DESCRIBED_BY, ENGINE_STARTING, TITLE_ID } from './Splash.constants';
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

/**
 * The welcome screen: the logo, what CosmoMap is, and "Start exploring" and "Take the tour". An
 * error swaps those two for a message and "Reload"; a browser without WebGPU never gets here.
 */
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
  return (
    <SceneText
      labelledBy={TITLE_ID}
      describedBy={DESCRIBED_BY}
      onDismiss={onExplore}
      onCover={onCover}
      covered={covered}
      className={styles.root}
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
        <SceneLink href={REPO_URL}>GitHub</SceneLink>.
      </p>

      {error ? <SplashFailure kind={error.kind} onReload={onReload} /> : null}

      <p className={styles.credits}>
        CosmoMap aims to accurately represent data from galaxy surveys, star catalogues, satellites
        and more.{' '}
        <button type="button" className={styles.readMore} onClick={onReadMore}>
          Read more
        </button>
      </p>

      {!error ? (
        <>
          {/* Last, so on a phone it is the row under the text; a desktop lifts it under Earth. */}
          <SplashActions blocked={blocked} onExplore={onExplore} onTour={onTour} />
          <SplashProgress
            progress={loadProgress ?? (blocked ? ENGINE_STARTING : null)}
            buttonRow={blocked ? 'waiting' : 'filled'}
          />
        </>
      ) : null}
    </SceneText>
  );
}

export default Splash;
