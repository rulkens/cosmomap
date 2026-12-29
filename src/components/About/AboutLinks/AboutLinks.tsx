import type { ReactNode } from 'react';
import SceneLink from '../../SceneText/SceneLink/SceneLink';
import { ABOUT_LINKS } from './AboutLinks.constants';
import styles from './AboutLinks.module.css';

/** The About screen's four ways out to the web. */
function AboutLinks(): ReactNode {
  return (
    <div className={styles.root}>
      {ABOUT_LINKS.map(({ href, text, Icon }) => (
        <SceneLink key={href} look="bare" className={styles.item} href={href}>
          <Icon size={18} />
          <span className={styles.text}>{text}</span>
        </SceneLink>
      ))}
    </div>
  );
}

export default AboutLinks;
