import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHONE_LAYOUT_QUERY } from '../../../src/data/layout/phoneLayoutQuery.constants';

// CSS cannot import the query `SceneText` measures by; a drifted copy puts the text at the bottom
// while the camera makes room on the left.
describe('the phone layout query', () => {
  it.each([
    'app/index.html',
    'src/components/SceneText/SceneText.module.css',
    'src/components/SceneText/SoftBlur/SoftBlur.module.css',
    'src/components/Splash/Splash.module.css',
    'src/components/Splash/SplashActions/SplashActions.module.css',
    'src/components/Splash/SplashFailure/SplashFailure.module.css',
    'src/components/About/About.module.css',
    'src/components/common/SplashProgress/SplashProgress.module.css',
  ])('is the one %s writes', (file) => {
    const css = readFileSync(resolve(__dirname, '../../..', file), 'utf8');
    expect(css).toContain(`@media ${PHONE_LAYOUT_QUERY} {`);
  });
});
