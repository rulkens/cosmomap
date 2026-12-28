/**
 * Shoot the Home flight's stills and cut-outs from a running app into
 * `packages/website/src/assets/flight/` (committed): per stop `<id>-<shape>.avif`, and
 * `<id>-cutout-<shape>.avif` for the stops with a cut-out (the subject alone, on transparency,
 * laid as `packages/website/src/data/flightCutouts.ts` says).
 *
 *   npm run site:flight-stills -- --url http://localhost:5178 [--only id,id] [--from-masters]
 *
 * Framing and lenses are in flightShotPlan.ts; `--from-masters` re-encodes the PNGs kept in
 * `data/shots/site/flight/` (gitignored).
 */
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

import type { FlightShape } from '../../packages/website/src/@types/FlightShape';
import { FLIGHT_CUTOUTS } from '../../packages/website/src/data/flightCutouts';
import { FLIGHT_STOPS } from '../../packages/website/src/data/flightStops';
import { heroFlight } from '../../src/compositions/clips/heroFlight';
import { evaluateClip } from '../../src/services/engine/camera/clips/evaluateClip';
import { expandVisibilityLayers } from '../../src/utils/animation/expandVisibilityLayers';
import { encodeFramedPose } from '../../src/utils/url/encodeFramedPose';
import { encodeLayerSwitches } from '../../src/utils/url/encodeLayerSwitches';
import { unixMsToJulianDays } from '../../src/utils/time/unixMsToJulianDays';
import { launchChromium } from '../utils/browser/launchChromium';
import { warnIfWrongCheckout } from '../utils/browser/warnIfWrongCheckout';
import { FLIGHT_SHOT_PLAN as PLAN } from './flightShotPlan';
import { HERO_MEDIA } from './heroMediaPlan';
import { SHOT_ENCODING } from './shotEncoding';
import { captureSiteShot } from './utils/captureSiteShot';
import { fadeEdges } from './utils/fadeEdges';
import { flightShotFrame } from './utils/flightShotFrame';

const MASTERS_DIR = 'data/shots/site/flight';
const OUT_DIR = 'packages/website/src/assets/flight';
const SHAPES: readonly FlightShape[] = ['landscape', 'portrait'];

const args = process.argv.slice(2);
const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const base = valueOf('--url');
const only = valueOf('--only')?.split(',');
const fromMasters = args.includes('--from-masters');
if (!base && !fromMasters) {
  console.error('usage: npm run site:flight-stills -- --url <app server> [--only id,id]');
  process.exit(1);
}

const clip = heroFlight(unixMsToJulianDays(Date.parse(PLAN.simTime))).data;
// What the clip's own `hide` cue takes out of the film.
const layers = encodeLayerSwitches(
  expandVisibilityLayers(['labels', 'cosmicStructure', 'milkyWayStructure', 'zoneOfAvoidance']).map(
    (address) => ({
      address,
      on: false,
    }),
  ),
);

mkdirSync(MASTERS_DIR, { recursive: true });
mkdirSync(OUT_DIR, { recursive: true });
const browser = fromMasters ? undefined : await launchChromium();
let warnCheckout = true;
try {
  for (const { id, atSec } of FLIGHT_STOPS) {
    if (only && !only.includes(id)) continue;
    const stop = PLAN.stops[id];
    if (!stop) throw new Error(`no flight shot plan for stop "${id}"`);
    // The recorder steps the clip before it captures, so film frame n shows the clip at (n + 1) / fps.
    const shown = Math.max(Math.round(atSec * HERO_MEDIA.fps), HERO_MEDIA.holdFrames ?? 0);
    const clipSec = (shown + 1) / HERO_MEDIA.fps;
    const pose = encodeFramedPose({ frame: 'absolute', pose: evaluateClip(clip, clipSec) });
    const link = `pose=${pose}&t=${PLAN.simTime}&layers=${layers}`;
    for (const shape of SHAPES) {
      const width = PLAN.width[shape];
      const still = { width, height: Math.round(width / PLAN.aspect[shape]) };
      const focal = stop.focal?.[shape] ?? PLAN.focal[shape];
      const takes = [{ name: `${id}-${shape}`, cutout: false, scale: 1 }];
      const scale = FLIGHT_CUTOUTS.scale[id];
      if (stop.cutout && scale) takes.push({ name: `${id}-cutout-${shape}`, cutout: true, scale });
      for (const take of takes) {
        // A cut-out is drawn at the still's own pixel scale: it is geometry, not dots, to match.
        const over = take.cutout ? 1 : (stop.supersample?.[shape] ?? PLAN.supersample[shape]);
        const frame = flightShotFrame(
          { width: still.width * over, height: still.height * over },
          FLIGHT_CUTOUTS.target[shape],
          focal,
          take.scale,
        );
        const master = join(MASTERS_DIR, `${take.name}.png`);
        if (browser) {
          const context = await browser.newContext({
            viewport: frame.canvas,
            deviceScaleFactor: 1,
          });
          try {
            const page = await context.newPage();
            const { master: png } = await captureSiteShot(page, base!, {
              link,
              size: frame.canvas,
              settings: {
                fovDeg: frame.fovDeg,
                settleMs: stop.settleMs ?? PLAN.settleMs,
                ...(take.cutout && {
                  matte: stop.cutout!.matte,
                  keepPasses: stop.cutout!.keepPasses,
                }),
              },
            });
            await sharp(png).extract(frame.crop).png().toFile(master);
            if (warnCheckout) await warnIfWrongCheckout(page);
            warnCheckout = false;
          } finally {
            await context.close();
          }
        }
        const density = take.cutout ? (stop.cutout!.density ?? 1) : 1;
        let picture = sharp(master).resize({
          width: Math.round(still.width * take.scale * density),
          kernel: 'lanczos3',
        });
        if (take.cutout) {
          const { data, info } = await picture.ensureAlpha().raw().toBuffer({
            resolveWithObject: true,
          });
          if (take.scale > 1) fadeEdges(data, info.width, info.height, PLAN.edgeFade);
          picture = sharp(data, { raw: info });
        }
        const file = join(OUT_DIR, `${take.name}.avif`);
        const quality = take.cutout
          ? (stop.cutout!.quality ?? PLAN.cutoutQuality)
          : (stop.quality?.[shape] ?? PLAN.quality);
        writeFileSync(file, await picture.avif({ ...SHOT_ENCODING.avif, quality }).toBuffer());
        console.log(`${take.name}  ${Math.round(statSync(file).size / 1024)} KB`);
      }
    }
  }
} finally {
  await browser?.close();
}
