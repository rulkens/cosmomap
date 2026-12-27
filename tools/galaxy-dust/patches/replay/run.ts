/**
 * Runs replay/index.html in headless Chrome and prints what it found: the GPU quilt against
 * reference/ (float library and packed).
 * usage: npx tsx tools/galaxy-dust/patches/replay/run.ts http://localhost:<port>
 */
import { launchChromium } from '../../../utils/browser/launchChromium';

const [url] = process.argv.slice(2);
const browser = await launchChromium();
const page = await browser.newPage();
page.on('console', (message) => console.log('page:', message.text()));
page.on('pageerror', (error) => console.log('page error:', error.message));
await page.goto(`${url}/tools/galaxy-dust/patches/replay/index.html`);
const result = await page.waitForFunction(() => (window as { result?: unknown }).result, null, {
  timeout: 180_000,
});
console.log(JSON.stringify(await result.jsonValue(), null, 1));
await browser.close();
