/**
 * Encode the Home flight's scrub video from a recording of the `heroFlight` clip into
 * `public/data/site/` (gitignored; it ships to R2, see docs/DEPLOY.md "Site media"). The
 * flight's stills are their own screenshots (shootFlightStills.ts).
 *
 *   npm run site:media -- [path/to/recording.mp4]
 *
 * `recordings/` is gitignored and lives only in the main checkout, so a
 * worktree run passes that checkout's absolute path.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { HERO_MEDIA } from './heroMediaPlan';
import { scrubVideoArgs } from './utils/scrubVideoArgs';

const DEFAULT_RECORDING = 'recordings/heroFlight-3840x2160-24fps-20261228-162001.mp4';
const VIDEO_DIR = 'public/data/site';

const input = process.argv[2] ?? DEFAULT_RECORDING;
if (!existsSync(input)) {
  console.error(`Recording not found: ${input}\nPass the path as the first argument.`);
  process.exit(1);
}

mkdirSync(VIDEO_DIR, { recursive: true });

// The name is versioned and the published copy immutable, so an existing file is never re-cut.
const video = join(VIDEO_DIR, HERO_MEDIA.videoFile);
if (existsSync(video)) {
  console.log(`video  ${video} exists, kept (bump videoFile to re-cut)`);
} else {
  execFileSync('ffmpeg', ['-v', 'error', ...scrubVideoArgs(HERO_MEDIA, input, video)], {
    stdio: 'inherit',
  });
  console.log(`video  ${video}  ${(statSync(video).size / 1024 / 1024).toFixed(1)} MB`);
}
