import type { ReactNode } from 'react';
import SceneLink from '../../SceneText/SceneLink/SceneLink';
import { CONTROLS_URL } from '../../../../packages/shared/src/data/siteUrls.constants';
import { ABOUT_KEYS } from './AboutKeys.constants';
import styles from './AboutKeys.module.css';

/** The keys worth knowing, and where the rest are. A phone has none, so it shows nothing. */
function AboutKeys(): ReactNode {
  return (
    <div className={styles.root}>
      <h2 className={styles.title}>Keyboard shortcuts</h2>
      <dl className={styles.keys}>
        {ABOUT_KEYS.map(({ shortcut, cap, does }) => (
          <div key={shortcut} className={styles.row}>
            <dt>
              <kbd className={styles.cap}>{cap}</kbd>
            </dt>
            <dd className={styles.does}>{does}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.all}>
        <SceneLink href={CONTROLS_URL}>All controls</SceneLink>
      </p>
    </div>
  );
}

export default AboutKeys;
