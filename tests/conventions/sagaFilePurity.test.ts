/**
 * A `*Saga.ts` file under `src/` declares only the saga it is named for: constants go to `data/`,
 * helpers and sub-sagas to their own files, types to `@types/`. A line check rather than a parse:
 * prettier keeps every top-level declaration, and nothing else, at column 0. `DEBT` only shrinks.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import { debtMismatches } from '../helpers/conventions/debtMismatches';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** Declarations beside the saga, per file. */
const DEBT: Readonly<Record<string, number>> = {
  'src/state/arrival/arrivalSaga.ts': 2,
  'src/state/camera/watchClipPathInspectSaga.ts': 1,
  'src/state/camera/watchOrientationChangeSaga.ts': 1,
  'src/state/exhibits/exhibitBodySaga.ts': 1,
  'src/state/exhibits/timeline/timelineHoldSaga.ts': 5,
  'src/state/exhibits/timeline/timelinePlaySaga.ts': 1,
  'src/state/input/watchKeyboardEventsSaga.ts': 1,
  'src/state/navigation/navigateSaga.ts': 8,
  'src/state/remote/remoteReceiverSaga.ts': 1,
  'src/state/scene/restoreSceneSaga.ts': 1,
  'src/state/selection/watchFocusSelectedSaga.ts': 2,
  'src/state/selection/watchRequestViewSaga.ts': 1,
  'src/state/selection/watchSelectionRevealSaga.ts': 2,
  'src/state/selectionRows/watchSelectionRowsSaga.ts': 1,
  'src/state/takeover/watchTakeoverSaga.ts': 1,
  'src/state/tour/pausableDwellSaga.ts': 1,
  'src/state/tour/waitUntilSaga.ts': 1,
  'src/state/url/watchHashReadSaga.ts': 1,
  'src/state/url/watchHashWriteSaga.ts': 2,
  'src/store/effects/watchFadesSaga.ts': 1,
  'src/store/effects/watchSwapFormatSaga.ts': 1,
  'src/store/effects/watchWakeSaga.ts': 2,
};

const DECLARATION =
  /^(export )?(?:default )?(?:declare )?(?:async )?(?:function\b\s*\*?|(?:const|let|var|type|interface|class|enum) )\s*([A-Za-z_$][\w$]*)/gm;
const BLOCK_COMMENT = /^[ \t]*\/\*[\s\S]*?\*\//gm;

function strayDeclarations(file: string): string[] {
  const source = readFileSync(file, 'utf8').replace(BLOCK_COMMENT, '');
  const declared = [...source.matchAll(DECLARATION)].map((m) => ({
    exported: !!m[1],
    name: m[2]!,
  }));
  const named = declared.findIndex((d) => d.exported && d.name === basename(file, '.ts'));
  // `rootSaga.ts` exports `mainSaga`: with no name match, the first export is the file's own.
  const own = named >= 0 ? named : declared.findIndex((d) => d.exported);
  return declared.filter((_, i) => i !== own).map((d) => d.name);
}

describe('a saga file holds only its saga', () => {
  it('no *Saga.ts declares anything beside it', () => {
    const files = walkFiles('src', ['Saga.ts']);
    expect(files.length).toBeGreaterThan(0);
    const found = new Map(files.map((file) => [file, strayDeclarations(file)] as const));
    expect(
      debtMismatches(found, DEBT),
      'Move each to its own file: a constant to data/, a function to utils/ (a sub-saga to its own ' +
        '*Saga.ts), a type to @types/.',
    ).toEqual([]);
  });
});
