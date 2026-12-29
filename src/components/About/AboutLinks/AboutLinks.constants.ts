import BugIcon from '../../../../packages/shared/src/components/icons/BugIcon/BugIcon';
import DatabaseIcon from '../../icons/DatabaseIcon/DatabaseIcon';
import GitHubIcon from '../../icons/GitHubIcon/GitHubIcon';
import GlobeIcon from '../../icons/GlobeIcon/GlobeIcon';
import {
  ISSUES_URL,
  REPO_URL,
  SITE_URL,
  SOURCES_URL,
} from '../../../../packages/shared/src/data/siteUrls.constants';

/** The About screen's four ways out to the web. */
export const ABOUT_LINKS = [
  { href: SITE_URL, text: 'cosmomap.org', Icon: GlobeIcon },
  { href: SOURCES_URL, text: 'Data sources', Icon: DatabaseIcon },
  { href: REPO_URL, text: 'Code on GitHub', Icon: GitHubIcon },
  { href: ISSUES_URL, text: 'Report a problem', Icon: BugIcon },
] as const;
