import type { ReactNode } from 'react';
import BugIcon from '../../../../packages/shared/src/components/icons/BugIcon/BugIcon';
import DatabaseIcon from '../../icons/DatabaseIcon/DatabaseIcon';
import GitHubIcon from '../../icons/GitHubIcon/GitHubIcon';
import GlobeIcon from '../../icons/GlobeIcon/GlobeIcon';
import styles from './AboutLinks.module.css';

const LINKS = [
  { href: 'https://cosmomap.org', text: 'cosmomap.org', Icon: GlobeIcon },
  { href: 'https://cosmomap.org/science/#sources', text: 'Data sources', Icon: DatabaseIcon },
  { href: 'https://github.com/rulkens/cosmomap', text: 'Code on GitHub', Icon: GitHubIcon },
  { href: 'https://github.com/rulkens/cosmomap/issues', text: 'Report a problem', Icon: BugIcon },
];

/** The About screen's four ways out to the web. */
function AboutLinks(): ReactNode {
  return (
    <div className={styles.root}>
      {LINKS.map(({ href, text, Icon }) => (
        <a key={href} className={styles.item} href={href} target="_blank" rel="noopener noreferrer">
          <Icon size={18} />
          <span className={styles.text}>{text}</span>
        </a>
      ))}
    </div>
  );
}

export default AboutLinks;
