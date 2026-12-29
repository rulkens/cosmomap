import type { ReactNode } from 'react';
import { ABOUT_LINKS } from './AboutLinks.constants';
import styles from './AboutLinks.module.css';

/** The About screen's four ways out to the web. */
function AboutLinks(): ReactNode {
  return (
    <div className={styles.root}>
      {ABOUT_LINKS.map(({ href, text, Icon }) => (
        <a key={href} className={styles.item} href={href} target="_blank" rel="noopener noreferrer">
          <Icon size={18} />
          <span className={styles.text}>{text}</span>
        </a>
      ))}
    </div>
  );
}

export default AboutLinks;
