/**
 * packages/nebula-workbench imports itself and `@cosmomap/shared` (by name, never by a relative
 * path: ADR 0017) freely; any other repo file only from the list below, which stays exact. npm
 * packages are not checked, nor are the package's own tests.
 */
import { existsSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cssSpecifiers } from '../helpers/conventions/cssSpecifiers';
import { tsSpecifiers } from '../helpers/conventions/tsSpecifiers';
import { walkFiles } from '../helpers/conventions/walkFiles';

const PACKAGE = 'packages/nebula-workbench';
const SHARED = 'packages/shared';
const BY_NAME = '@cosmomap/shared/';

const ALLOWED: ReadonlySet<string> = new Set([
  'src/@types/data/nebula/NebulaLook.d.ts',
  'src/@types/data/nebula/NebulaRecipe.d.ts',
  'src/@types/data/nebula/NebulaRecipeLayer.d.ts',
  'src/@types/gpu/timing/GpuTimingService.d.ts',
  'src/@types/history/History.d.ts',
  'src/@types/rendering/BloomDef.d.ts',
  'src/@types/rendering/CompositorDef.d.ts',
  'src/@types/rendering/Ready.d.ts',
  'src/@types/rendering/UpsampleDef.d.ts',
  'src/@types/rendering/VolumeAccumulationPlan.d.ts',
  'src/data/bloomConstants.ts',
  'src/data/defaults.ts',
  'src/layers/nebulae/@types/NebulaVolume.d.ts',
  'src/layers/nebulae/@types/NebulaVolumeSidecar.d.ts',
  'src/layers/nebulae/march/@types/NebulaDef.d.ts',
  'src/layers/nebulae/march/data/nebulaMarchStepsByTier.constants.ts',
  'src/layers/nebulae/march/data/nebulaSampleCapByTier.constants.ts',
  'src/layers/nebulae/march/data/nebulaTargetScale.constants.ts',
  'src/layers/nebulae/march/render/draw/drawNebula.ts',
  'src/layers/nebulae/march/render/nebulaRenderer.ts',
  'src/services/gpu/compileAllSpecs.ts',
  'src/services/gpu/ready.ts',
  'src/services/gpu/renderers/bloom/render/bloomRenderer.ts',
  'src/services/gpu/renderers/bloom/render/encode/encodeBloom.ts',
  'src/services/gpu/renderers/compositor/render/compositorRenderer.ts',
  'src/services/gpu/renderers/compositor/render/draw/drawComposite.ts',
  'src/services/gpu/renderers/upsample/render/draw/drawUpsample.ts',
  'src/services/gpu/renderers/upsample/render/overUpsampleRenderer.ts',
  'src/services/gpu/timing/gpuTimingService.ts',
  'src/services/loading/createJitterMaskSlot.ts',
  'src/services/loading/volume/fetchVolumePyramidSidecar.ts',
  'src/services/loading/volume/loadVolumePyramid.ts',
  'src/utils/camera/projection/computeForegroundViewProj.ts',
  'src/utils/gpu/reducedTargetSize.ts',
  'src/utils/history/pushHistory.ts',
  'src/utils/history/redoHistory.ts',
  'src/utils/history/startHistory.ts',
  'src/utils/history/undoHistory.ts',
  'src/utils/math/cubeModelMatrices.ts',
  'src/utils/math/narrowMat4.ts',
  'src/utils/volume/planVolumeAccumulation.ts',
  'src/utils/volume/volumePyramidLevels.ts',
  'src/utils/volume/volumePyramidPlacement.ts',
  'tools/@types/camera/ViewPose.d.ts',
  'tools/@types/gpu/BloomTargets.d.ts',
  'tools/nebulae/parseNebulaLook.ts',
  'tools/nebulae/parseNebulaRecipe.ts',
  'tools/nebulae/utils/formatNebulaJson.ts',
  'tools/utils/async/createRafLoop.ts',
  'tools/utils/browser/launchChromium.ts',
  'tools/utils/camera/createOrbitCameraInput.ts',
  'tools/utils/gpu/toBloomPassInputs.ts',
  'tools/utils/http/readJsonBody.ts',
  'tools/utils/http/sendJson.ts',
  'tools/utils/io/devPorts.ts',
  'tools/utils/io/rawDataRegistry.ts',
  'tools/utils/io/writeJsonAtomic.ts',
  'tools/utils/io/writeTextAtomic.ts',
  'tools/utils/perf/createFrameTimer.ts',
  'tools/utils/perf/createPassTimingWindows.ts',
  'tools/utils/perf/createReportThrottle.ts',
  'tools/utils/vite/weslStaticPlugin.ts',
]);

const isFile = (path: string) => existsSync(path) && statSync(path).isFile();

// Repo-relative file a path names; `?static` and an omitted extension allowed.
function fileAt(path: string): string | undefined {
  const base = relative(process.cwd(), resolve(path.replace(/\?.*$/, '')));
  return ['', '.ts', '.tsx', '.d.ts'].map((ext) => base + ext).find(isFile);
}

const specifiers = (file: string) =>
  file.endsWith('.css') ? cssSpecifiers(file) : tsSpecifiers(file);

const relativeTargets = (file: string) =>
  specifiers(file)
    .filter((spec) => spec.startsWith('.'))
    .map((spec) => fileAt(join(dirname(file), spec)) ?? join(dirname(file), spec))
    .filter((target) => !target.startsWith(`${PACKAGE}/`));

const files = walkFiles(PACKAGE, ['.ts', '.tsx', '.css']).filter(
  (file) => !file.startsWith(`${PACKAGE}/tests/`),
);
const imported = new Set(files.flatMap(relativeTargets));

describe('packages/nebula-workbench imports from outside itself only what is listed', () => {
  expect(files.length).toBeGreaterThan(0);

  it.each(files)('%s', (file) => {
    const targets = relativeTargets(file);
    expect(
      targets.filter((target) => target.startsWith(`${SHARED}/`)),
      `Import the shared package by name, ${BY_NAME}src/…`,
    ).toEqual([]);
    expect(
      targets.filter((target) => !ALLOWED.has(target)),
      'Import it from @cosmomap/shared, or move it into the workbench if only it uses it.',
    ).toEqual([]);
    expect(
      specifiers(file).filter(
        (spec) => spec.startsWith(BY_NAME) && !fileAt(join(SHARED, spec.slice(BY_NAME.length))),
      ),
      'These name no file in packages/shared.',
    ).toEqual([]);
  });

  it('lists only files the workbench still imports', () => {
    expect(
      [...ALLOWED].filter((path) => !imported.has(path)),
      'Nothing imports these any more: delete them from ALLOWED.',
    ).toEqual([]);
  });

  it('resolves @cosmomap/shared to this checkout', () => {
    expect(realpathSync('node_modules/@cosmomap/shared'), 'run `npm ci`').toBe(
      realpathSync(SHARED),
    );
  });
});
