// The site's own addresses, read from the root package.json so each is written once.
import { bugs, homepage, repository } from '../../../../package.json';

export const SITE_URL = homepage;
export const CONTROLS_URL = `${SITE_URL}/docs/reference/controls/`;
export const SOURCES_URL = `${SITE_URL}/science/#sources`;
export const REPO_URL = repository.url.replace(/\.git$/, '');
export const ISSUES_URL = bugs.url;
