import { describe, expect, it } from 'vitest';
import pkg from '../../../../package.json';
import {
  ISSUES_URL,
  REPO_URL,
  SITE_URL,
} from '../../../../packages/shared/src/data/siteUrls.constants';

describe('siteUrls', () => {
  it('matches the addresses in the root package.json', () => {
    expect([SITE_URL, REPO_URL, ISSUES_URL]).toEqual([
      pkg.homepage,
      pkg.repository.url.replace(/\.git$/, ''),
      pkg.bugs.url,
    ]);
  });
});
