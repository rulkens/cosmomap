import type { ReactNode } from 'react';
import SceneLink from '../../SceneText/SceneLink/SceneLink';
import { ABOUT_LINKS } from './AboutLinks.constants';
import styles from './AboutLinks.module.css';

/** The links out of the About screen. */
function AboutLinks(): ReactNode {
  return (
    <ul className={styles.root}>
      {ABOUT_LINKS.map(({ href, text, Icon }) => (
        <li key={href}>
          <SceneLink look="bare" className={styles.item} href={href}>
            <Icon size={18} />
            <span className={styles.text}>{text}</span>
          </SceneLink>
        </li>
      ))}
    </ul>
  );
}

export default AboutLinks;
