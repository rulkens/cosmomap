/**
 * About — the screen behind the About button and "Read more": what CosmoMap is,
 * its links and keys, the imagery credit and who made it.
 */

import type { ReactNode } from 'react';
import AboutKeys from './AboutKeys/AboutKeys';
import AboutLinks from './AboutLinks/AboutLinks';
import SceneText from '../SceneText/SceneText';
import LogoLink from '../LogoLink/LogoLink';
import HeartIcon from '../icons/HeartIcon/HeartIcon';
import type { ViewCover } from '../../@types/layout/ViewCover';
import linkStyles from '../SceneText/link.module.css';
import styles from './About.module.css';

export type AboutProps = {
  readonly version: string;
  readonly onClose: () => void;
  readonly onCover: (cover: ViewCover | null) => void;
};

function About({ version, onClose, onCover }: AboutProps): ReactNode {
  return (
    <SceneText
      label="About CosmoMap"
      onDismiss={onClose}
      onCover={onCover}
      className={styles.column}
    >
      <LogoLink className={styles.logo} />
      <p className={styles.say}>
        CosmoMap shows the universe as one 3D scene, built from star and galaxy catalogues.
      </p>
      <AboutLinks />
      <AboutKeys />
      <div className={styles.foot}>
        {/* EOX's licence sets the wording. */}
        <p className={styles.credit}>
          <a
            className={linkStyles.quiet}
            href="https://cloudless.eox.at"
            target="_blank"
            rel="noopener noreferrer"
          >
            EOxCloudless
          </a>{' '}
          by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025)
        </p>
        <p className={styles.maker}>
          <span>
            Made by{' '}
            <a
              className={linkStyles.quiet}
              href="https://rulkens.com/about"
              target="_blank"
              rel="noopener noreferrer"
            >
              Alexander Rulkens
            </a>{' '}
            with{' '}
            <span className={styles.heart} role="img" aria-label="love">
              <HeartIcon size={14} />
            </span>
          </span>
          <span className={styles.version}>{version}</span>
        </p>
      </div>
    </SceneText>
  );
}

export default About;
