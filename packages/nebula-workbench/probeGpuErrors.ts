/**
 * probeGpuErrors: opens the workbench headless, walks its views and volumes, and fails on any page,
 * console or WebGPU error. Nothing else reaches this engine.
 *   npm run nebula-workbench:probe
 */
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChromium } from '../../tools/utils/browser/launchChromium';

const BOOT_TIMEOUT_MS = 60_000;
/** Long enough for the march to reach its sample cap after a change. */
const SETTLE_MS = 1500;

async function main(): Promise<void> {
  const server = await createServer({
    configFile: fileURLToPath(new URL('./vite.config.ts', import.meta.url)),
    server: { port: 0, host: 'localhost' },
  });
  await server.listen();
  const url = server.resolvedUrls!.local[0]!;
  const browser = await launchChromium();
  const errors: string[] = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      const text = message.text();
      if (message.type() === 'error' || /WebGPU|GPUValidation|Invalid \w+/.test(text)) {
        errors.push(text);
      }
    });
    await page.goto(`${url}?gpuTimings`);
    const shown = page.getByText(/^(shipped|draft) volume$/);
    await shown.waitFor({ timeout: BOOT_TIMEOUT_MS });
    await page.waitForTimeout(SETTLE_MS);
    for (const name of ['Side', 'Back', 'Close', 'Draft', 'Shipped', 'Sun', 'Compare with image']) {
      const button = page.getByRole('button', { name, exact: true });
      if ((await button.count()) === 0 || (await button.isDisabled())) {
        console.log(`skipped ${name}: no such control`);
        continue;
      }
      await button.click();
      await page.waitForTimeout(SETTLE_MS);
    }
    for (const slider of await page.getByRole('slider').all()) {
      await slider.press('ArrowRight');
    }
    await page.waitForTimeout(SETTLE_MS);
  } finally {
    await browser.close();
    await server.close();
  }
  const unique = [...new Set(errors)];
  unique.forEach((error) => console.error(error));
  console.log(unique.length === 0 ? 'PASS: no errors' : `FAIL: ${unique.length} error(s)`);
  process.exitCode = unique.length === 0 ? 0 : 1;
}

void main();
