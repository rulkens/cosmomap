import type { ArmNetLayer } from '../../../@types/matcher/ArmNetLayer';
import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import type { GalaxyStructureTraceOptions } from '../../../@types/matcher/GalaxyStructureTraceOptions';
import type { TraceSide } from '../../../@types/matcher/TraceSide';
import { finishArmCurves } from '../learnedTrace/link/finishArmCurves';
import { linkArmEvidence } from '../learnedTrace/linkArmEvidence';
import { predictArmEvidence } from '../learnedTrace/predictArmEvidence';
import { fillCoverageHoles } from './fillCoverageHoles';
import { mirrorColumns } from './filter/mirrorColumns';
import { ridgeBank } from './filter/ridgeBank';
import { rowNoiseScale } from './filter/rowNoiseScale';
import { despeckle } from './grid/despeckle';
import { evidenceOnGrid } from './grid/evidenceOnGrid';
import { localContrast } from './grid/localContrast';
import { mirrorEvidence } from './grid/mirrorEvidence';
import { sampleCoverage } from './grid/sampleCoverage';
import { sampleDiscLogPolar } from './grid/sampleDiscLogPolar';
import { segmentRewards } from './path/segmentRewards';
import { imageFeatures } from './judge/imageFeatures';
import { nodeFeatures } from './judge/nodeFeatures';
import { proposeCurves } from './propose/proposeCurves';
import {
  TRACE_COLUMNS,
  TRACE_MIN_ROW,
  TRACE_ROWS,
  TRACE_SCALE_SETS,
  TRACE_STEP,
} from './structureTrace.constants';
import { windingSense } from './windingSense';

/**
 * Every curve worth judging on an image, with the node model's inputs for each of its nodes.
 * Split from traceGalaxyStructure so tools/arm-tracer-training fits on exactly these inputs.
 */
export function judgeProposals(
  seenImage: DustScoreImage,
  layers: readonly ArmNetLayer[],
  seenOptions: GalaxyStructureTraceOptions = {},
) {
  let image = seenImage;
  let options = seenOptions;
  if (seenOptions.dustMap && seenOptions.coverage) {
    const closed = fillCoverageHoles(seenImage, seenOptions.coverage);
    image = closed.image;
    options = { ...seenOptions, coverage: closed.coverage };
  }
  const { inclination = 0, majorAxisAngle = 0, polarity = 'bright', innerRadius } = options;
  const excluded = options.coverage
    ? sampleCoverage(image, options.coverage, inclination, majorAxisAngle)
    : new Uint8Array(TRACE_ROWS * TRACE_COLUMNS);
  const minRow =
    innerRadius === undefined
      ? TRACE_MIN_ROW
      : Math.max(0, Math.round(TRACE_ROWS - 1 + Math.log(innerRadius) / TRACE_STEP));
  const clean = despeckle(sampleDiscLogPolar(image, inclination, majorAxisAngle));
  const contrast = localContrast(clean, polarity, excluded);

  const banks = TRACE_SCALE_SETS.map((scales) => {
    const [plus, minus] = ridgeBank(contrast, scales);
    for (const plane of [...plus, ...minus])
      for (let i = 0; i < plane.length; i++) if (excluded[i]) plane[i] = 0;
    return [plus, minus.map(mirrorColumns)];
  });
  const mirroredMask = Uint8Array.from(mirrorColumns(Float32Array.from(excluded)));
  const sides = ([1, -1] as const).map((sense, s): TraceSide => {
    const orient = (grid: Float32Array) => (sense > 0 ? grid : mirrorColumns(grid));
    const mask = sense > 0 ? excluded : mirroredMask;
    return {
      sense,
      clean: orient(clean),
      contrast: orient(contrast),
      excluded: mask,
      sets: banks.map((pair) => {
        // The noise is both senses' typical response: arms inflate one of them.
        const both = pair[0]!.map((plane, k) => {
          const other = mirrorColumns(pair[1]![k]!);
          return plane.map((v, i) => (v + other[i]!) / 2);
        });
        const noise = rowNoiseScale(both, excluded);
        return { bank: pair[s]!, noise, rewards: segmentRewards(pair[s]!, noise) };
      }),
    };
  });
  const evidence = predictArmEvidence(image, layers, options);
  // Only the linked arms vote: the node model was fitted without the spurs.
  const arms = finishArmCurves(linkArmEvidence(evidence), evidence).filter(
    (curve) => curve.kind === 'arm' && curve.nodes.length >= 3,
  );
  const seen = evidenceOnGrid(evidence, excluded);
  const { sense, agreement } = windingSense(seen);
  const [side, other] = sense > 0 ? [sides[0]!, sides[1]!] : [sides[1]!, sides[0]!];
  const grid = sense > 0 ? seen : mirrorEvidence(seen);

  const proposals = proposeCurves(side, grid, arms, minRow);
  const linkedPoints = arms.flatMap(({ nodes, significance }) =>
    nodes.map(
      ({ angle, radius }) =>
        [radius * Math.cos(angle), radius * Math.sin(angle), significance] as const,
    ),
  );
  const features = nodeFeatures(
    proposals,
    side,
    grid,
    linkedPoints,
    imageFeatures(side, other, grid.arm, agreement),
  );
  return { side, evidence, proposals, features, minRow };
}
