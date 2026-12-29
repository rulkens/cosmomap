import type { ReactNode } from 'react';
import AboutKeys from './AboutKeys/AboutKeys';
import AboutLinks from './AboutLinks/AboutLinks';
import SceneText from '../SceneText/SceneText';
import SceneLink from '../SceneText/SceneLink/SceneLink';
import LogoLink from '../LogoLink/LogoLink';
import ActionPill from '../common/ActionPill/ActionPill';
import HeartIcon from '../icons/HeartIcon/HeartIcon';
import { TITLE_ID } from './About.constants';
import type { ViewCover } from '../../@types/layout/ViewCover';
import styles from './About.module.css';

export type AboutProps = {
  readonly version: string;
  readonly onClose: () => void;
  readonly onCover: (cover: ViewCover | null) => void;
};

/**
 * The screen behind the About button and "Read more": what CosmoMap is, its links and keys, the
 * imagery credit and who made it.
 */
function About({ version, onClose, onCover }: AboutProps): ReactNode {
  return (
    <SceneText labelledBy={TITLE_ID} onDismiss={onClose} onCover={onCover} className={styles.root}>
      {/* For a screen reader on a phone, which has no Esc and no "beside the text". */}
      <ActionPill className={styles.close} label="Close" onClick={onClose} />
      <h1 id={TITLE_ID} className={styles.title} aria-label="About CosmoMap">
        <LogoLink className={styles.logo} />
      </h1>
      <p className={styles.say}>
        CosmoMap shows the universe as one 3D scene, built from star and galaxy catalogues.
      </p>
      <AboutLinks />
      <AboutKeys />
      <div className={styles.foot}>
        {/* EOX's licence sets the wording. */}
        <p className={styles.credit}>
          <SceneLink look="quiet" href="https://cloudless.eox.at">
            EOxCloudless
          </SceneLink>{' '}
          by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025)
        </p>
        <p className={styles.maker}>
          <span>
            Made by{' '}
            <SceneLink look="quiet" href="https://rulkens.com/about">
              Alexander Rulkens
            </SceneLink>{' '}
            with{' '}
            <span className={styles.heart} role="img" aria-label="love">
              <HeartIcon size={14} />
            </span>
          </span>
          <span>{version}</span>
        </p>
      </div>
    </SceneText>
  );
}

export default About;
