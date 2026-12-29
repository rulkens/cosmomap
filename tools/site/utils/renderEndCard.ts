import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { Browser } from '@playwright/test';

import { SITE_ORIGIN } from '../../../packages/website/src/data/site';
import { MAKER_NAME } from '../../../packages/website/src/data/siteIdentity';
import { FILM_SOURCES } from '../FILM_SOURCES';
import { PRESS_KIT } from '../pressKitPlan';
import { SITE_CARD_LINE } from '../SITE_CARD_LINE';
import { dataUrl } from './dataUrl';
import { wordmarkSvg } from './wordmarkSvg';

const FONT = join(import.meta.dirname, '../fonts/CormorantGaramond-SemiBold.ttf');
const TEXT_FONT = createRequire(import.meta.url).resolve(
  '@fontsource-variable/jost/files/jost-latin-wght-normal.woff2',
);

/**
 * The press film's end card, a 1920x1080 PNG to lay over the flight's last frame: its black scrim is
 * see-through, so that frame stays faintly behind the words.
 */
export async function renderEndCard(browser: Browser): Promise<Buffer> {
  const font = readFileSync(FONT);
  const logo = dataUrl(wordmarkSvg(font, PRESS_KIT.inks.light), 'image/svg+xml');
  const rows = [['Made by', MAKER_NAME], ...FILM_SOURCES];
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  try {
    await page.setContent(`<style>
        @font-face { font-family: Card; font-weight: 600; src: url(${dataUrl(font, 'font/ttf')}); }
        @font-face { font-family: CardText; font-weight: 100 900; src: url(${dataUrl(readFileSync(TEXT_FONT), 'font/woff2')}); }
        body { margin: 0; width: 1920px; height: 1080px; background: rgb(0 0 0 / 0.78); overflow: hidden; }
        main { position: absolute; inset: 0; display: grid; align-content: center; padding-left: 200px; color: #e8eeff; }
        img { width: 900px; margin-left: -4px; }
        h2 { font: 600 60px/1.1 Card; margin: 14px 0 26px; }
        a { font: 400 32px CardText; color: #a9cdf7; }
        dl { display: grid; grid-template-columns: max-content 1fr; gap: 10px 32px; font: 400 26px/1.3 CardText; margin: 90px 0 0; }
        dt { color: #93a0c2; }
        dd { margin: 0; color: #d5def6; }
      </style><main><img src="${logo}"><h2>${SITE_CARD_LINE}</h2><a>${new URL(SITE_ORIGIN).host}</a>
      <dl>${rows.map(([shows, source]) => `<dt>${shows}</dt><dd>${source}</dd>`).join('')}</dl></main>`);
    await page.evaluate(() => document.fonts.ready);
    return await page.screenshot({ omitBackground: true });
  } finally {
    await page.close();
  }
}
